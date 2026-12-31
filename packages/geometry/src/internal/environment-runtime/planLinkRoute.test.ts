import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRoutePlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { digestTestContent } from "../test/model/digestTestContent";
import { UnresolvedWaterDepth } from "./UnresolvedWaterDepth";
import { environmentFrame } from "./environmentFrame";
import { planLinkRoute } from "./planLinkRoute";
import { prepareLinkRouteGraph } from "./prepareLinkRouteGraph";

const body: IAutoMovieRoutePlan.IBody = {
  shapes: [{
    kind: "box", id: "box", material: "wood",
    transform: environmentFrame({ x: 0, y: 0, z: 0 }),
    halfExtents: { x: 0.375, y: 0.5, z: 0.5 },
  }],
  contacts: [{ x: 0, z: 0 }],
  turning: { radius: 0, courses: [0] },
  slope: 1, step: 0, gap: 0,
};

function portal(id: string, spaceId: string = id, x: number = 0): IAutoMovieEnvironmentRouteGraph.IPortal {
  return {
    id, spaceId, kind: "opening", width: 1, height: 1,
    frame: environmentFrame({ x, y: 0, z: 0 }),
  };
}

function arc(
  connectorId: string, from: string, to: string, length: number, width: number = 1,
  section: Partial<IAutoMovieEnvironmentRouteGraph.ISection> = {},
): IAutoMovieEnvironmentRouteGraph.ILink {
  return {
    connectorId, from, to, length, fixtureId: null,
    sections: [{
      kind: "level", width, height: 1, spaceId: from, surfaceId: null, availableStart: null,
      points: [{ x: 0, y: 0, z: 0 }, { x: length, y: 0, z: 0 }],
      ...section,
    }],
  };
}

const portals = [portal("A"), portal("B"), portal("C")];
const plan = AutoMovieGeometryEnvironment.planLinkRoute;

it("distinguishes overflowing travel from disconnection and keeps representable alternatives", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const far = { ...origin, x: 1e308 };
  const outward = arc("out", "A", "B", far.x);
  const back = arc("back", "B", "C", far.x, 1, { points: [far, origin] });
  const results: string[] = [];
  for (const radius of [0, 0.01]) {
    const request = { from: "A", to: "C", body: { ...body, turning: { radius, courses: [0, 180] } } };
    for (const graph of [
      { portals: [portal("A"), portal("B", "B", far.x), portal("C")], links: [outward, back] },
      { portals, links: [{ ...outward, to: "C", sections: [...outward.sections, ...back.sections] }] },
      { portals: [portal("A"), portal("B", "hall", far.x), portal("C", "hall")], links: [outward] },
    ]) {
      const failed = plan({ ...request, graph });
      results.push(failed.success ? String(failed.value.length) : failed.errors[0]!.kind);
      const direct = arc("short", "A", "C", 2, 1, { points: [origin, { ...origin, x: 1 }, origin] });
      const shorter = plan({ ...request, graph: { ...graph, links: [...graph.links, direct] } });
      assert.ok(shorter.success);
      assert.equal(shorter.value.length, 2);
      assert.deepEqual(shorter.value.pieces.map(({ connectorId }) => connectorId), ["short"]);
    }
    const disconnected = plan({ ...request, graph: { portals, links: [outward] } });
    assert.ok(!disconnected.success);
    assert.equal(disconnected.errors[0]!.kind, "disconnected");
    const limit = plan({ ...request, graph: { portals, links: [arc("limit", "A", "C", Number.MAX_VALUE)] } });
    assert.ok(limit.success);
    assert.equal(limit.value.length, Number.MAX_VALUE);
  }
  assert.deepEqual(results, Array(6).fill("length"));
});

it("preserves a split unsupported crossing through the installed environment reader", () => {
  const entries = ["a", "b", "c"].map((id, i) => ({
    type: "place", id, place: { offset: { x: i * 0.6, y: 0, z: 0 } },
    content: { type: "enclosed", extrude: {
      outline: { type: "rectangle", x: 0, z: 0, width: 0.5, depth: 2 }, height: 2,
    } },
  }));
  const links = [
    { id: "first", from: ["a"], to: ["b"], width: 1, height: 2, support: "none" },
    { id: "second", from: ["b"], to: ["c"], width: 1, height: 2, support: "none" },
  ];
  const ctx = {
    digest: digestTestContent,
    member: () => ({ id: "pier", field: (name: string) =>
      name === "entries" ? { value: entries } : name === "links" ? { value: links } : undefined }),
  };
  type Definition = { execute(context: unknown, asked: unknown): unknown };
  const env = AutoMovieGeometryEnvironment.install({
    register: (def: Definition) => (_: unknown, asked: unknown) => def.execute(ctx, asked),
  } as unknown as IAutoMovieCompilerRegistry)({
    run: (_: unknown, ask: (context: unknown) => unknown) => ask(ctx),
  } as unknown as IAutoMovieCompilerRequest);
  const compiled = env.compile("pier");
  assert.ok(compiled.success, JSON.stringify(compiled.success ? null : compiled.errors));
  const graph = env.routeGraph(compiled.value);
  assert.ok(graph.success);
  assert.equal(graph.value.links.length, 4);
  for (const [from, to, at] of [["pier/a", "pier/c", "second"], ["pier/c", "pier/a", "first"]] as const) {
    for (const maxUnsupportedSpan of [1, 1.2, 1]) {
      const result = env.linkRoute({
        environment: compiled.value, from, to,
        body: { ...body, manners: [{ id: "jump", support: "none", maxUnsupportedSpan }] },
      });
      assert.equal(result.success, maxUnsupportedSpan === 1.2);
      if (result.success) assert.equal(result.value.length, 1.2);
      else assert.deepEqual(result.errors.map((e) => e.domain === "route"
        ? [e.kind, e.connectorId, e.measured, e.bound] : e.kind), [["unsupported-span", at, 1.2, 1]]);
    }
  }
});

it("carries the open gap across a portal and only resets at a landing", () => {
  for (const [from, to] of [["A", "C"], ["C", "A"]] as const) {
    for (const [length, pass] of [[0.5, true], [0.5 + Number.EPSILON, false], [0.6, false]] as const) {
      const first = arc("leave", from, "B", 0.5, 1, { support: "none" });
      const second = arc("arrive", "B", to, length, 1, { support: "none" });
      const split = [first, second];
      const whole = { ...first, to, length: 0.5 + length, sections: [...first.sections, ...second.sections] };
      for (const links of [split, [whole], [...split, arc("seam", "B", "B", 0)]]) {
        const request = { from, to, body: { ...body, gap: 1, manners: [{ id: "jump", support: "none" as const }] } };
        const result = plan({ ...request, graph: { portals, links } });
        assert.equal(result.success, pass);
        if (!result.success) assert.deepEqual(result.errors.map((e) => [e.kind, e.measured, e.bound]),
          [["gap", 0.5 + length, 1]]);
        const rest = plan({ ...request, graph: { portals, links: [...split, arc("rest", "B", "B", 1)] } });
        assert.equal(rest.success, true);
        assert.equal(rest.value.length, (pass ? 0.5 : 1.5) + length);
      }
    }
  }
});

it("opens a mixed link only if all required manners are available", () => {
  const rail = arc("rail", "A", "B", 1, 1, { support: "holds", sites: [
    { thing: ["rail"], site: "start" }, { thing: ["rail"], site: "end" },
  ] });
  const ford = arc("ford", "B", "C", 1, 1, { support: "fluid" });
  const mixed = { ...rail, to: "C", sections: [...rail.sections, ...ford.sections] };
  for (const radius of [0, 1]) {
    const reads: string[] = [];
    const request = {
      graph: { portals, links: [mixed] }, from: "A", to: "C",
      body: { ...body, turning: { radius, courses: [0] }, manners: [{ id: "rail", support: "holds" as const }] },
      onLinkOpened: (link: typeof rail) => { reads.push(link.connectorId); },
      resolveSite: () => { reads.push("site"); return null; },
      fluidDepth: (_section: IAutoMovieEnvironmentRouteGraph.ISection, link: typeof rail) => {
        reads.push("depth/" + link.connectorId);
        return null;
      },
    };
    const result = plan(request);
    assert.equal(result.success, false);
    assert.equal(result.errors[0]!.kind, "missing-manner");
    assert.deepEqual(reads, []);
    const alternate = plan({ ...request, graph: { portals, links: [mixed, arc("bridge", "A", "C", 3)] } });
    assert.equal(alternate.success, true);
    assert.deepEqual(reads, ["bridge", "depth/bridge"]);
  }
});

it("resolves each shared rung once per directed crossing and refreshes moved sites", () => {
  for (const n of [8, 16]) {
    const chain = Array.from({ length: n }, (_, i) => arc("ladder", "A", "C", 1, 1, {
      support: "holds", sites: [
        { thing: ["ladder", "rail"], site: String(i) },
        { thing: ["ladder", "rail"], site: String(i + 1) },
      ],
    }).sections[0]!);
    const link = { ...arc("ladder", "A", "C", n), sections: chain };
    for (const offset of [0, 2, 0]) {
      let probes = 0;
      const result = plan({
        graph: { portals, links: [link] }, from: "A", to: "C",
        body: { ...body, manners: [{ id: "climb", support: "holds", maxHoldReach: 1 }] },
        resolveSite: ({ site }) => { ++probes; return { x: offset, y: Number(site), z: 0 }; },
      });
      assert.equal(result.success, true);
      assert.equal(result.value.length, n);
      assert.deepEqual(result.value.pieces[0]!.holds, Array.from({ length: n + 1 }, (_, y) => ({ x: offset, y, z: 0 })));
      assert.equal(probes, n + 1);
    }
  }
});

it("ranks failed moving crossings by the resolved distance", () => {
  const moving = arc("moving", "A", "C", 1, 0.5, {
    support: "holds", sites: [{ thing: ["rail"], site: "tip", point: 1 }],
  });
  for (const x of [1, 4, 1]) {
    const result = plan({
      from: "A", to: "C", resolveSite: () => ({ x, y: 0, z: 0 }),
      body: { ...body, manners: [{ id: "rail", support: "holds" }] },
      graph: { portals, links: [moving, arc("fixed", "A", "C", 2, 0.5)] },
    });
    assert.equal(result.success, false);
    assert.equal(result.errors[0]!.connectorId, x === 1 ? "moving" : "fixed");
  }
});

it("reuses the link index across different accepted and refused route pairs", () => {
  for (const n of [16, 32]) {
    let rows = 0;
    let builds = 0;
    const nodes = Array.from({ length: 2 * n }, (_, i) => portal(String(i)));
    const edges = Array.from({ length: n }, (_, i) => ({
      ...arc(String(i), String(2 * i), String(2 * i + 1), 1, i % 2 ? 0.5 : 1),
      get from() { ++rows; return String(2 * i); },
    }));
    const graph = { portals: nodes, get links() { ++builds; return edges; } };
    const prepared = prepareLinkRouteGraph(graph);
    assert.deepEqual([builds, rows], [0, 0]);
    for (let round = 0; round < 2; ++round) {
      rows = 0;
      for (let i = 0; i < n; ++i) {
        const result = planLinkRoute({ graph, from: String(2 * i), to: String(2 * i + 1), body }, prepared);
        assert.equal(result.success, i % 2 === 0);
        if (!result.success) assert.equal(result.errors[0]!.connectorId, String(i));
      }
      assert.equal(builds, 1);
      assert.ok(rows <= (round ? n : 2 * n));
    }
    for (let i = 0; i < n; ++i)
      plan({ graph, from: String(2 * i), to: String(2 * i + 1), body });
    assert.equal(builds, n + 1);
    assert.ok(rows >= n * n);
  }
});

it("rebuilds changed connectivity and preserves ordered detours across portal and link edits", () => {
  const nodes = [...portals, portal("D")];
  const left = arc("left", "A", "B", 1);
  const right = arc("right", "A", "D", 1);
  const through = arc("pass", "B", "C", 1);
  const around = arc("detour", "D", "C", 1);
  const open = { portals: nodes, links: [left, right, through, around] };
  const retained = prepareLinkRouteGraph(open);
  const request = { from: "A", to: "C", body };
  const first = planLinkRoute({ ...request, graph: open }, retained);
  assert.ok(first.success);
  assert.equal(first.value.length, 2);
  const changes = [
    { portals: nodes, links: [left, right, around] },
    { portals: nodes, links: [left, right] },
    { portals: nodes.slice().reverse(), links: [right, left, around, through] },
    { portals: nodes.filter(({ id }) => id !== "D"), links: [left, right, around] },
    open,
  ];
  const results = changes.map((graph) => planLinkRoute({ ...request, graph }, retained));
  const direct = changes.map((graph) => plan({ ...request, graph }));
  assert.deepEqual(direct.map(({ value }) => value?.length), [2, undefined, 2, undefined, 2]);
  assert.deepEqual(direct[0]!.value?.pieces.map((p) => p.connectorId), ["right", "detour"]);
  assert.deepEqual(results, direct);
  assert.deepEqual(planLinkRoute({ ...request, graph: open }, retained), first);
});

it("uses the resolved holds for water and rejects incomplete moving paths", () => {
  const moving = arc("moving", "A", "C", 1, 0.5, {
    support: "holds", sites: [{ thing: ["rail"], site: "tip", point: 1 }],
  });
  const incomplete = arc("incomplete", "A", "C", 1, 1, {
    support: "holds", sites: [{ thing: ["rail"], site: "tip" }],
  });
  for (const x of [1, 4, 1]) {
    const resolveSite = () => ({ x, y: 0, z: 0 });
    const request = {
      from: "A", to: "C", resolveSite,
      body: { ...body, maxWaterDepth: 0.8, manners: [{ id: "rail", support: "holds" as const }] },
    };
    const water = AutoMovieGeometryEnvironment.prepareWaterQuery({ waters: [{
      id: "pool", path: ["pool"], frame: portals[0]!.frame, levelAnchor: { x: 3, y: 1, z: 0 },
      restLevel: 1, bedDepth: 1, regionSpaceId: null, unbounded: false,
      bounds: { min: { x: 2.5, y: 0, z: -1 }, max: { x: 3.5, y: 1, z: 1 } },
    }] });
    const wet = plan({ ...request, fluidDepth: water.fluidDepth, graph: { portals, links: [{
      ...moving, sections: [{ ...moving.sections[0]!, width: 1 }],
    }] } });
    assert.equal(wet.success, x === 1);
    if (!wet.success) assert.deepEqual(wet.errors.map((e) => [e.kind, e.measured, e.bound]), [["depth", 1, 0.8]]);
    const missing = plan({ ...request, graph: { portals, links: [incomplete] },
      fluidDepth: () => assert.fail("an incomplete path cannot be sampled") });
    assert.equal(missing.success, false);
    assert.equal(missing.errors[0]!.kind, "missing-site");
    assert.equal(moving.sections[0]!.points[1].x, 1);
  }
});

it("checks slope, step, gap and turning at each section before choosing a detour", () => {
  const start = { x: 0, y: 0, z: 0 };
  const corner = { x: 1, y: 0, z: 0 };
  const end = { x: 1, y: 0, z: 1 };
  const lower = 1 - Number.EPSILON / 2;
  for (const [kind, section, limit, outside] of [
    ["slope", { kind: "grade", points: [start, { ...corner, y: 0.2 }] }, 0.2, 0.2 - Number.EPSILON / 8],
    ["step", { kind: "tread", points: [start, { ...start, y: 0.25 }, { ...corner, y: 0.25 }] }, 0.25, 0.25 * lower],
    ["gap", { support: "none" }, 1, lower],
    ["turning", { points: [start, corner, end] }, 1, 1 + Number.EPSILON],
  ] as const) {
    const short = arc("short", "A", "C", 1, 1, section);
    for (const bound of [limit, outside]) {
      const traveler = {
        ...body, step: bound, gap: bound, slope: bound,
        turning: { radius: kind === "turning" ? bound : 0, courses: [0] },
        manners: [{ id: "cross", support: "none" as const }],
      };
      const request = { body: traveler, from: "A", to: "C" };
      const result = plan({ ...request, graph: { portals, links: [short] } });
      assert.equal(result.success, bound === limit, kind);
      if (!result.success) assert.deepEqual(result.errors.map((e) => [e.kind, e.measured, e.bound]), [[kind, limit, bound]]);
      const alternate = plan({ ...request, graph: { portals, links: [
        short, arc("deck", "A", "B", 2), arc("exit", "B", "C", 2),
      ] } });
      assert.equal(alternate.success, true);
      assert.deepEqual(alternate.value.pieces.map((p) => p.connectorId), bound === limit ? ["short"] : ["deck", "exit"]);
    }
  }
  const split = {
    ...arc("elbow", "A", "C", 2),
    sections: [
      ...arc("entry", "A", "B", 1).sections,
      ...arc("exit", "B", "C", 1, 1, { points: [corner, end] }).sections,
    ],
  };
  const result = plan({
    graph: { portals, links: [split] }, from: "A", to: "C",
    body: { ...body, turning: { radius: 2, courses: [0] } },
  });
  assert.equal(result.success, false);
  assert.equal(result.errors[0]!.kind, "turning");
});


it("keeps feasible approaches and shares the turn radius across successive links", () => {
  const a = { x: -3, y: 0, z: 0 };
  const b = { ...a, x: 0 };
  const c = { ...b, z: 1 };
  const d = { ...b, z: 3 };
  const positions = [a, b, c, d, b];
  const nodes = ["A", "B", "C", "D", "seam"].map((id, i) => ({
    ...portal(id, id === "seam" ? "B" : id), frame: environmentFrame(positions[i]!),
  }));
  const short = arc("short", "A", "B", 3, 1, { points: [a, b] });
  const wide = arc("wide", "A", "B", 11, 1, {
    points: [a, { ...a, z: -4 }, { ...b, z: -4 }, b],
  });
  const straight = arc("straight", "C", "D", 2, 1, { points: [c, d] });
  for (const from of ["B", "seam"]) {
    const exit = arc("exit", from, "C", 1, 1, { points: [b, c] });
    for (const span of [false, true]) {
      const solve = (links: IAutoMovieEnvironmentRouteGraph.ILink[], radius: number, to = "C") =>
        plan({ graph: { portals: nodes, links }, from: "A", to, body: {
          ...body, turning: { radius, courses: [0] },
          ...(span && { manners: [{ id: "hang", support: "holds" as const, maxUnsupportedSpan: 1 }] }),
        } });
      assert.equal(solve([short, exit], 1).success, true);
      const radius = 1 + Number.EPSILON;
      const blocked = solve([short, exit], radius);
      assert.equal(blocked.success, false);
      assert.deepEqual(blocked.errors.map((e) => [e.kind, e.connectorId, e.measured, e.bound]),
        [["turning", "exit", 1, radius]]);
      const detour = solve([short, wide, exit], radius);
      assert.equal(detour.success, true);
      assert.deepEqual(detour.value.pieces.map((piece) => piece.connectorId), ["wide", "exit"]);
      assert.equal(detour.value.length, 12);
      // Continuing straight supplies room beyond a short outgoing section.
      assert.equal(solve([short, exit, straight], 2, "D").success, true);
    }
  }
});

it("charges both bends on a shared run and breaks the turn at a carrier", () => {
  const a = { x: -2, y: 0, z: 0 };
  const b = { ...a, x: 0 };
  const c = { ...b, z: 2 };
  const d = { ...c, x: 2 };
  const approach = arc("approach", "A", "B", 4, 1, { points: [a, b, c] });
  const exit = arc("exit", "B", "C", 2, 1, { points: [c, d] });
  const request = { from: "A", to: "C", graph: { portals, links: [approach, exit] } };
  for (const radius of [1, 1 + Number.EPSILON]) {
    const traveler = { ...body, turning: { radius, courses: [0] } };
    const answer = plan({ ...request, body: traveler });
    assert.equal(answer.success, radius === 1);
    if (!answer.success) assert.equal(answer.errors[0]!.measured, 1);
    const lifted = arc("lift", "B", "C", 2, 1, { kind: "carried", points: [c, d] });
    assert.equal(plan({ ...request, graph: { portals, links: [approach, lifted] },
      body: { ...traveler, manners: [{ id: "ride", support: "carrier" }] } }).success, true);
  }
});

it("preserves a turn through a floor transfer and distinguishes a separated overpass", () => {
  const west = { x: -3, y: 0, z: 0 };
  const crossing = { ...west, x: 0 };
  const north = { ...crossing, z: 3 };
  const approach = arc("approach", "A", "B", 3, 1, { points: [west, crossing] });
  const traveler = { ...body, turning: { radius: 1, courses: [0] } };
  const run = (height: number, transfer: number, clearance: number) => {
    const arrival = { ...crossing, y: height, z: transfer };
    const nodes = [
      { ...portal("A"), frame: environmentFrame(west) },
      { ...portal("B", "lower"), frame: environmentFrame(crossing) },
      { ...portal("turn", height ? "upper" : "lower"), frame: environmentFrame(arrival) },
      { ...portal("C"), frame: environmentFrame({ ...north, y: height }) },
    ];
    const lower = { ...approach, sections: [{ ...approach.sections[0]!, height: clearance }] };
    const upper = arc("exit", "turn", "C", 3 - transfer, 1, {
      points: [arrival, { ...north, y: height }],
    });
    return plan({ graph: { portals: nodes, links: [lower, upper] }, from: "A", to: "C", body: traveler });
  };
  const reached = run(0, 0.5, 1);
  assert.equal(reached.success, true);
  assert.equal(reached.value.length, 6);
  assert.deepEqual(reached.value.pieces.map((p) => p.connectorId), ["approach", "exit"]);
  for (const [height, clearance, reason] of [
    [3, 1, "disconnected"], [0, 1 - Number.EPSILON / 2, "headroom"],
  ] as const) {
    const denied = run(height, 0, clearance);
    assert.equal(denied.success, false);
    assert.equal(denied.errors[0]!.kind, reason);
  }
  const turnBack = arc("return", "B", "C", 3, 1, { points: [crossing, west] });
  const request = { from: "A", to: "C", graph: { portals, links: [approach, turnBack] } };
  const forward = plan({ ...request, body: traveler });
  assert.equal(forward.success, false);
  assert.equal(forward.errors[0]!.kind, "turning");
  const reversible = plan({ ...request, body: { ...traveler, turning: { radius: 1, courses: [0, 180] } } });
  assert.equal(reversible.success, true);
  assert.equal(reversible.value.length, 6);
});

it("orders route breaches before length and minimizes distance at the winning threshold", () => {
  function blocker(links: IAutoMovieEnvironmentRouteGraph.ILink[]): string | null {
    const result = plan({ graph: { portals, links }, from: "A", to: "C", body });
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0]!.kind, "width");
    return result.errors[0]!.connectorId;
  }
  for (const length of [4, 2_000_000]) {
    assert.equal(blocker([
      arc("direct", "A", "C", 1, 0.5),
      arc("detour", "A", "B", length, 0.500001),
      arc("finish", "B", "C", 1),
    ]), "detour");
  }
  // A long prefix with smaller excess loses when both prefixes face the same final limit.
  assert.equal(blocker([
    arc("direct", "A", "C", 4, 0.5),
    arc("long", "A", "B", 5, 0.625),
    arc("short", "A", "B", 1, 0.5),
    arc("finish", "B", "C", 1, 0.5),
  ]), "finish");
  assert.equal(blocker([
    arc("low", "A", "C", 1, 0.74, { height: 0.5 }),
    arc("narrow", "A", "C", 2, 0.65),
  ]), "narrow");
  assert.equal(blocker([
    { ...arc("mixed", "A", "C", 1, 0.74), sections: [
      ...arc("entry", "A", "B", 0.5, 0.74).sections,
      ...arc("exit", "B", "C", 0.5, 0.25).sections,
    ] },
    arc("alternate", "A", "C", 2, 0.65),
  ]), "alternate");
  const feasible = plan({
    from: "A", to: "C", body,
    graph: { portals, links: [
      arc("closed", "A", "C", 1, 0.5), arc("open", "A", "B", 3), arc("exit", "B", "C", 1),
    ] },
  });
  assert.equal(feasible.success, true);
  assert.equal(feasible.value.length, 4);
  assert.deepEqual(feasible.value.pieces.map((p) => p.connectorId), ["open", "exit"]);
});

it("retains default floor beside a taller manner", () => {
  const optional = { id: "tall", support: "floor", minHeadroom: 2.1 } as const;
  const low = { id: "crouch", support: "floor", minHeadroom: 1.1 } as const;
  const walker = { ...body, shapes: [{ kind: "box" as const, id: "body", material: "wood",
    transform: environmentFrame(), halfExtents: { x: 0.25, y: 0.85, z: 0.25 } }] };
  for (const [height, manners, expected] of [
    [1.9, [], undefined], [1.9, [optional], undefined], [1.7, [optional, low], undefined],
    [2.1, [optional], "tall"], [1.7, [{ ...optional, minHeadroom: 1.7 }], "tall"],
    [1.1, [optional, low], "crouch"], [1, [optional, low], null],
  ] as const) {
    const result = plan({
      from: "A", to: "C", body: { ...walker, manners },
      graph: { portals, links: [arc("gate", "A", "C", 1, 1, { height })] },
    });
    assert.equal(result.success, expected !== null);
    if (result.success) assert.equal(result.value.pieces[0]!.manner, expected);
    else assert.deepEqual(result.errors.map((e) => [e.kind, e.bound]), [["headroom", 1.1]]);
  }
});

it("prefers the authored ten metre piece on a floor tie in both directions", () => {
  const nodes = [portal("A", "hall", 0), portal("B", "hall", 10), portal("C", "outside", 12)];
  const graph = { portals: nodes, links: [
    arc("walk", "A", "B", 10), arc("walk", "B", "A", 10), arc("step", "B", "C", 2),
  ] };
  for (const [from, to, length, ids] of [
    ["A", "B", 10, ["walk"]], ["B", "A", 10, ["walk"]],
    ["A", "C", 12, ["walk", "step"]], ["B", "B", 0, []],
  ] as const) {
    const result = plan({ graph, from, to, body });
    assert.equal(result.success, true);
    assert.equal(result.value.length, length);
    assert.deepEqual(result.value.pieces.map((p) => p.connectorId), ids);
  }
});

it("reports each manner change on a single connector in travel order", () => {
  const part = (support: "holds" | "none", x: number) =>
    arc("line", "A", "C", 0.25, 1, { support,
      points: [{ x, y: 0, z: 0 }, { x: x + 0.25, y: 0, z: 0 }],
    }).sections[0]!;
  const link = { ...arc("line", "A", "C", 1), sections: [
    part("holds", 0), part("holds", 0.25), part("none", 0.5), part("holds", 0.75),
  ] };
  for (const limited of [false, true]) {
    const trip = plan({
      from: "A", to: "C", graph: { portals, links: [link] },
      body: { ...body, gap: 0.25, manners: [
        { id: "hang", support: "holds", ...(limited && { maxUnsupportedSpan: 1 }) },
        { id: "jump", support: "none" },
      ] },
    });
    assert.equal(trip.success, true);
    assert.equal(trip.value.length, 1);
    assert.deepEqual(trip.value.pieces.map((p) => [p.connectorId, p.support, p.manner, p.length, p.holds?.map((h) => h.x)]), [
      ["line", "holds", "hang", 0.5, [0, 0.25, 0.5]],
      ["line", "none", "jump", 0.25, undefined],
      ["line", "holds", "hang", 0.25, [0.75, 1]],
    ]);
  }
});

it("identifies the first unsupported crossing even when a later link extends the breach", () => {
  const trip = plan({
    from: "A", to: "D", graph: { portals: [...portals, portal("D")], links: [
      arc("first", "A", "B", 0.6, 1, { support: "none" }),
      arc("second", "B", "C", 0.6, 1, { support: "none" }),
      arc("third", "C", "D", 0.6, 1, { support: "none" }),
    ] },
    body: { ...body, manners: [{ id: "jump", support: "none", maxUnsupportedSpan: 1 }] },
  });
  assert.equal(trip.success, false);
  assert.deepEqual(trip.errors.map((e) => [e.kind, e.connectorId, e.measured, e.bound]),
    [["unsupported-span", "second", 1.2, 1]]);
});

it("uses inclusive physical limits independently of mesh welding", () => {
  const lower: number = 1 - Number.EPSILON / 2;
  for (const [kind, section, reach, span, depth] of [
    ["width", { width: 0.75 - Number.EPSILON / 2 }, 1, 1, 1],
    ["headroom", { height: lower }, 1, 1, 1],
    ["hold-reach", {}, lower, 1, 1],
    ["unsupported-span", {}, 1, lower, 1],
    ["depth", {}, 1, 1, 1 + Number.EPSILON],
    [null, { width: 0.75 }, 1, 1, 1],
  ] as const) {
    const result = plan({
      graph: { portals, links: [arc("bridge", "A", "C", 1, 1, { support: "holds", ...section })] },
      from: "A", to: "C",
      body: { ...body, maxWaterDepth: 1, manners: [{
        id: "climb", support: "holds", maxHoldReach: reach, maxUnsupportedSpan: span,
      }] },
      fluidDepth: () => depth,
    });
    assert.equal(result.success ? null : result.errors[0]!.kind, kind);
    if (result.success) assert.equal(result.value.length, 1);
    else assert.equal(result.errors[0]!.connectorId, "bridge");
  }
});

it("skips unsupported route reads in diagnosis and shares site and depth trials", () => {
  for (const n of [8, 16]) {
    let sites: number = 0;
    let opened: number = 0;
    let depths: number = 0;
    const links = Array.from({ length: n }, (_, i) => arc(String(i), "A", "C", 1, 1, {
      support: "holds", sites: [{ thing: ["rail"], site: "first" }, { thing: ["rail"], site: "last" }],
    }));
    const request = {
      graph: { portals, links }, from: "A", to: "C", body,
      onLinkOpened: () => { ++opened; },
      resolveSite: () => { ++sites; return null; },
    };
    const absent = plan(request);
    assert.equal(absent.success, false);
    assert.equal(absent.errors[0]!.kind, "missing-manner");
    assert.deepEqual([opened, sites], [0, 0]);
    const climber: IAutoMovieRoutePlan.IBody = { ...body, manners: [{ id: "climb", support: "holds" }] };
    const missing = plan({ ...request, body: climber });
    assert.equal(missing.success, false);
    assert.equal(missing.errors[0]!.kind, "missing-site");
    assert.deepEqual([opened, sites], [n, n]);
    const enabled = plan({
      ...request, body: climber,
      resolveSite: ({ site }) => ({ x: site === "first" ? 0 : 1, y: 0, z: 0 }),
    });
    assert.equal(enabled.success, true);
    assert.deepEqual(enabled.value.pieces[0]!.holds, [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }]);
    const wader: IAutoMovieRoutePlan.IBody = { ...body, manners: [
      { id: "walk", support: "fluid", maxDepth: 0.5 },
      { id: "swim", support: "fluid", maxDepth: 1 },
    ] };
    const graph = { portals, links: links.map((link) => arc(link.connectorId, "A", "C", 1, 1, { support: "fluid" })) };
    for (const depth of [1.1, 0.8, 1.1]) {
      depths = 0;
      const result = plan({ ...request, graph, body: wader, fluidDepth: () => { ++depths; return depth; } });
      assert.equal(depths, n);
      assert.equal(result.success, depth <= 1);
      if (result.success) assert.equal(result.value.pieces[0]!.manner, "swim");
      else assert.deepEqual(result.errors.map((e) => [e.kind, e.measured, e.bound]), [["depth", depth, 1]]);
    }
  }
});

it("retains distance on a same space transfer without expanding a floor clique", () => {
  for (const n of [8, 16]) {
    let reads: number = 0;
    let builds: number = 0;
    const peers = Array.from({ length: n }, (_, i) => ({
      ...portal(String(i), "room", i),
      get frame() { ++reads; return environmentFrame({ x: i, y: 0, z: 0 }); },
    }));
    const graph = {
      portals: [...peers, portal("end")],
      get links() { ++builds; return [arc("door", String(n - 1), "end", 2)]; },
    };
    const request = { graph, from: "0", to: "end", body };
    const prepared = prepareLinkRouteGraph(graph);
    assert.equal(planLinkRoute({ ...request, to: "0" }, prepared).success, true);
    assert.equal(builds, 0);
    const first = planLinkRoute(request, prepared);
    assert.equal(first.success, true);
    assert.equal(first.value.length, n + 1);
    assert.deepEqual(first.value.pieces.map((p) => p.connectorId), ["door"]);
    assert.ok(reads <= 2 * (n - 1));
    assert.deepEqual(planLinkRoute(request, prepared), first);
    assert.equal(builds, 1);
    assert.deepEqual(plan(request), first);
    assert.deepEqual(plan(request), first);
    assert.equal(builds, 3);
  }
});

it("carries the limiting manner across portals and keeps supported alternatives", () => {
  const climb = { id: "climb", support: "holds", maxUnsupportedSpan: 1 } as const;
  const jump = { id: "jump", support: "none", maxUnsupportedSpan: 2 } as const;
  const request = { from: "A", to: "C", body: { ...body, manners: [climb, jump] } };
  for (const [a, b, pass] of [
    [0.6, 0.6, false], [0.5, 0.5, true], [0.5, 0.5 + Number.EPSILON, false],
    [1, Number.EPSILON / 4, false],
  ] as const) {
    for (const [from, to] of [["A", "C"], ["C", "A"]] as const) {
      const links = [
        arc("rail", from, "B", a, 1, { support: "holds" }),
        arc("leap", "B", to, b, 1, { support: "none" }),
      ];
      const whole = { ...arc("whole", from, to, a + b), sections: [
        links[0]!.sections[0]!, links[1]!.sections[0]!,
      ] } as const;
      for (const path of [links, [whole]]) {
        const result = plan({ ...request, from, to, graph: { portals, links: path } });
        assert.equal(result.success, pass);
        if (!result.success) {
          const error = result.errors[0]!;
          assert.deepEqual([error.kind, error.manner, error.bound], ["unsupported-span", "climb", 1]);
          assert.ok(error.measured !== null && error.measured > 1);
        }
      }
    }
  }
  const links = [
    arc("rail", "A", "B", 0.6, 1, { support: "holds" }),
    arc("seam", "B", "B", 0),
    arc("leap", "B", "C", 0.6, 1, { support: "none" }),
  ];
  const second = plan({
    ...request, graph: { portals, links },
    body: { ...body, manners: [climb, { ...climb, id: "swing", maxUnsupportedSpan: 1.5 }, jump] },
  });
  assert.equal(second.success, true);
  assert.deepEqual(second.value.pieces.map((piece) => piece.manner), ["swing", "jump"]);
  for (const landing of [arc("landing", "A", "B", 2), arc("landing", "B", "B", 1)]) {
    const reads: string[] = [];
    const result = plan({
      ...request, graph: { portals, links: [...links, landing] },
      body: { ...request.body, maxWaterDepth: 0 },
      fluidDepth: (_, link) => { reads.push(link.connectorId); return null; },
    });
    assert.equal(result.success, true);
    assert.deepEqual(result.value.pieces.map((piece) => piece.connectorId),
      landing.from === "A" ? ["landing", "leap"] : ["rail", "landing", "leap"]);
    assert.equal(reads.filter((id) => id === "leap").length, 1);
  }
});

it("retains a depth bracket across manners and leaves unrelated callback errors intact", () => {
  const graph = { portals, links: [arc("ford", "A", "C", 1, 1, { support: "fluid" })] };
  let reads: number = 0;
  const request = {
    from: "A", to: "C", graph,
    fluidDepth: (): never => { ++reads; throw new UnresolvedWaterDepth(0.75, 1); },
  };
  const walk = { id: "walk", support: "fluid", maxDepth: 0.875 } as const;
  const swim = { id: "swim", support: "fluid", maxDepth: 1 } as const;
  const wader = { ...body, manners: [walk] };
  const blocked = plan({ ...request, body: wader });
  assert.equal(blocked.success, false);
  assert.deepEqual(blocked.errors.map((e) => [e.kind, e.measured, e.bound]), [["depth", null, 0.875]]);
  const alternative = plan({ ...request, body: { ...body, manners: [walk, swim] } });
  assert.equal(alternative.success, true);
  assert.equal(alternative.value.pieces[0]!.manner, "swim");
  assert.equal(reads, 2);
  const failure = new Error("depth reader failed");
  assert.throws(() => plan({ ...request, body: wader, fluidDepth: () => { throw failure; } }), failure);
});
