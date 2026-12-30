import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentCourt,
  AutoMovieEnvironmentFixture,
  AutoMovieEnvironmentGround,
  AutoMovieEnvironmentNetwork,
  AutoMovieEnvironmentRoom,
  AutoMovieEnvironmentSite,
  AutoMovieEnvironmentSpace,
  AutoMovieEnvironmentSpine,
  AutoMovieEnvironmentStack,
  AutoMovieEnvironmentTiers,
  AutoMovieEnvironmentTrack,
  AutoMovieEnvironmentWorkLine,
} from "../../index";
import { plainBox } from "./place-changes/plainBox";

const frame = (x: number, y = 0) => ({ xyz: [x, y, 0], xyzw: [0, 0, 0, 1] }) as const;
const box = plainBox([0.5, 0.5, 0.5]);
const bench = { name: "seat", frame: frame(0), use: { part: {
  ...box, ports: { ...box.ports, top: { frame: frame(0, 0.25), accepts: "support" as const } },
} } };
const cell: IAutoMoviePartSpace = {
  type: "space", id: "cell", places: [bench],
  ports: { wait: { anchor: ["seat", "top"], accepts: "both" } },
};
const cells = { name: "bay", keys: ["a", "b", "c"], space: cell };
const taller = { ...bench, name: "tower", use: { part: plainBox([0.5, 1, 0.5]) } };
const replacement = { b: { space: { ...cell, places: [taller], ports: {} } } };
const orders = [["a", "b"], ["a", "b", "c"], ["c", "b", "a"], ["a", "c"], ["a", "b"]] as const;
const xs = { a: 2, b: 5, c: 8 } as const;
type Key = keyof typeof xs;

function read(owner: AutoMovieCompiler, space: IAutoMoviePartSpace, faulty = false) {
  const api = owner.environment;
  const result = api.compile({ id: "grounds", type: "environment", entries: [], space });
  const errors = result.success ? [] : result.errors.map(({ kind, segments, reason }) => ({ kind, segments, reason }));
  assert.equal(result.success, !faulty, JSON.stringify(errors));
  assert.ok(result.value, JSON.stringify(errors));
  const graph = api.routeGraph(result.value);
  const drawings = api.display(result.value);
  assert.ok(graph.value && drawings.value, JSON.stringify(errors));
  return {
    placed: result.value.placements.map(({ path, frame, bounds, id }) => ({ path, frame, bounds, id })),
    draws: drawings.value.map(({ placement }) => placement),
    links: graph.value.links.map(({ connectorId, from, to }) => ({ connectorId, from, to })),
    errors,
    warnings: result.warnings ?? [],
  };
}

type Shot = ReturnType<typeof read>;

function edited(owner: AutoMovieCompiler, space: IAutoMoviePartSpace, faulty = false) {
  using fresh = new AutoMovieCompiler();
  const shot = read(owner, space, faulty);
  assert.deepEqual(shot, read(fresh, space, faulty));
  return shot;
}

function member(shot: Shot, ...path: string[]) {
  const hits = shot.placed.filter((one) => JSON.stringify(one.path) === JSON.stringify(path));
  assert.equal(hits.length, 1, JSON.stringify(shot.placed.map((one) => one.path)));
  return hits[0]!;
}

test("Fixture.placementSet and Room.roomSpace keep slots, copies and the requested membership", () => {
  using owner = new AutoMovieCompiler();
  const use = { part: box, slot: { demand: { mount: "mount" } } };
  for (const keys of orders) {
    const copies = keys.map((key) => ({ key, frame: frame(xs[key]) }));
    const pieces = [{ name: "row", part: { ...use, copies }, frame: frame(0) }];
    const placed = AutoMovieEnvironmentFixture.placementSet({ pieces });
    assert.equal(placed[0]!.use.slot, use.slot);
    assert.deepEqual(placed[0]!.use.copies, copies);
    const group = edited(owner, AutoMovieEnvironmentSpace.compose({ id: "row", places: placed }));
    assert.deepEqual(group.placed.map(({ path }) => path), keys.map((key) => ["row", key]));
    const room = AutoMovieEnvironmentRoom.roomSpace({
      id: "shop", pieces: keys.map((key) => ({ name: key, part: use, frame: frame(xs[key]) })),
    });
    const single = edited(owner, room);
    assert.deepEqual(single.placed.map(({ path }) => path), keys.map((key) => [key]));
    for (const key of keys) {
      assert.equal(member(group, "row", key).frame.position.x, xs[key]);
      assert.equal(member(single, key).frame.position.x, xs[key]);
    }
  }
  const room = AutoMovieEnvironmentRoom.roomSpace({ id: "annex", pieces: [
    { name: "good", part: use, frame: frame(0) },
    { name: "bad", part: { type: "reference", target: "part-model", id: "unknown" }, frame: frame(4) },
  ] });
  assert.equal(room.id, "annex");
  const faulty = edited(owner, room, true);
  assert.ok(faulty.errors.some(({ reason }) => reason.includes("unknown")), JSON.stringify(faulty.errors));
  member(faulty, "good");
});

test("Site.placement and Space.compose distinguish a renamed definition from a moved occurrence", () => {
  using owner = new AutoMovieCompiler();
  const reference = { type: "reference", target: "part-model", id: "block" } as const;
  assert.ok(owner.parts.replace([{ type: "part-model", id: "block", root: { part: box } }]).success);
  const make = (id: string, use: AutoMovieEnvironmentSite.IPartSlot, name = "one", x = 2) =>
    AutoMovieEnvironmentSpace.compose({ id, places: [
      AutoMovieEnvironmentSite.placement({ name, frame: frame(x), use }),
      { ...bench, name: "other", frame: frame(6) },
    ] });
  const first = make("porch", box);
  const changed = make("lobby", box);
  assert.equal(changed.id, "lobby");
  assert.deepEqual(changed.places, first.places);
  const before = read(owner, first);
  assert.deepEqual(read(owner, changed), before);
  for (const source of [{ part: box }, reference, { part: reference }])
    assert.deepEqual(read(owner, make("porch", source)), before);
  const moved = read(owner, make("porch", reference, "one", 3));
  assert.equal(member(moved, "one").frame.position.x, 3);
  assert.deepEqual(member(moved, "other"), member(before, "other"));
  assert.equal(member(read(owner, make("porch", reference, "new")), "new").frame.position.x, 2);
  const absent = read(owner, make("porch", { ...reference, id: "absent" }), true);
  assert.ok(absent.errors.some(({ reason }) => reason.includes("absent")));
  assert.deepEqual(member(absent, "other"), member(before, "other"));
  assert.deepEqual(read(owner, first), before);
});

test("Court.compose swaps one bay and retains the middle child", () => {
  using owner = new AutoMovieCompiler();
  const middle = { name: "square", frame: frame(0), space: {
    ...cell, children: [{ name: "inner", frame: frame(-1), space: cell }],
  } };
  const make = (replace: boolean) => AutoMovieEnvironmentCourt.compose({
    id: "court", radius: 5, middle, cells: { ...cells, byKey: replace ? replacement : undefined },
  });
  const before = edited(owner, make(false));
  const after = edited(owner, make(true));
  member(after, "square", "bay", "b", "tower");
  assert.ok(!after.placed.some(({ path }) => path[2] === "b" && path[3] === "seat"));
  for (const path of [["square", "inner", "seat"], ["square", "bay", "a", "seat"], ["square", "bay", "c", "seat"]])
    assert.deepEqual(member(after, ...path), member(before, ...path));
  assert.deepEqual(read(owner, make(false)), before);
});

test("Tiers.compose retains ordered rows, replaces one and diagnoses a removed viewpoint", () => {
  using owner = new AutoMovieCompiler();
  const make = (keys: readonly string[], replace = false) => AutoMovieEnvironmentTiers.compose({
    id: "stand", stage: { ...bench, name: "stage", frame: frame(-3) },
    cells: { ...cells, keys, byKey: replace ? replacement : undefined }, rise: 1, run: 2,
    sights: [{ id: "view", from: ["bay", "b", replace ? "tower" : "seat"], to: ["stage"], bound: "at-least", share: 1 }],
  });
  for (const keys of orders) {
    const missing = !keys.some((key) => key === "b");
    const shot = edited(owner, make(keys), missing);
    assert.deepEqual(shot.placed.filter(({ path }) => path[0] === "bay").map(({ path }) => path[1]), keys);
    keys.forEach((key, index) => assert.equal(member(shot, "bay", key, "seat").frame.position.y, index));
    if (missing) assert.ok(shot.errors.some(({ segments }) => segments.includes("sights")), JSON.stringify(shot.errors));
  }
  const after = edited(owner, make(cells.keys, true));
  member(after, "bay", "b", "tower");
  assert.ok(!after.placed.some(({ path }) => path[1] === "b" && path[2] === "seat"));
});

test("Spine.compose rejects invalid spacing and short courses beside another child", () => {
  using owner = new AutoMovieCompiler();
  const make = (spacing: number, end: number) => AutoMovieEnvironmentSpace.compose({
    id: "store", places: [bench], children: [{
      name: "line", frame: frame(4), space: AutoMovieEnvironmentSpine.compose({
        id: "row", cells, spacing, course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: end }] },
      }),
    }],
  });
  const before = read(owner, make(2, 6));
  for (const [step, end] of [[-1, 6], [2, 3], [2, 0]] as const) {
    const bad = edited(owner, make(step, end), true);
    assert.deepEqual(member(bad, "seat"), member(before, "seat"));
    assert.ok(bad.errors.some(({ segments }) => segments.includes("repeat")), JSON.stringify(bad.errors));
  }
  assert.deepEqual(read(owner, make(2, 6)), before);
});

test("Stack.compose links the named levels and keeps the lower level after a bad link", () => {
  using owner = new AutoMovieCompiler();
  const make = (name: string, height: number) => AutoMovieEnvironmentStack.compose({
    id: "stack", cells, height, links: [{ id: "stairs", from: ["bay", "a", "wait"], to: ["bay", name, "wait"] }],
  });
  const before = edited(owner, make("b", 3));
  assert.equal(before.links.length, 2);
  assert.equal(member(before, "bay", "b", "seat").frame.position.y, 3);
  const absent = edited(owner, make("missing", 3), true);
  assert.ok(absent.errors.some(({ segments }) => segments.includes("links")), JSON.stringify(absent.errors));
  assert.deepEqual(member(absent, "bay", "a", "seat"), member(before, "bay", "a", "seat"));
  // Height is a signed chain step. A negative one places the next level below the first.
  const inverted = make("b", -1);
  assert.equal(member(edited(owner, inverted), "bay", "b", "seat").frame.position.y, -1);
  assert.deepEqual(read(owner, make("b", 3)), before);
});

test("WorkLine.compose places a reused framed load only by its first waiting port", () => {
  using owner = new AutoMovieCompiler();
  const load = { name: "load", space: cell, by: ["wait"] as const };
  const make = (reuse: boolean, x: number) => {
    const framed = { ...load, frame: frame(18) };
    return AutoMovieEnvironmentWorkLine.compose({
      id: "line", load: reuse ? framed : load,
      stations: [
        { cell: { name: "left", space: cell, frame: frame(x) }, wait: "wait" },
        { cell: { name: "right", space: cell, frame: frame(8) }, wait: "wait" },
      ],
    });
  };
  const before = read(owner, make(false, 2));
  assert.deepEqual(edited(owner, make(true, 2)), before);
  const moved = edited(owner, make(true, 4));
  assert.equal(member(moved, "load", "seat").frame.position.x, 4);
  assert.deepEqual(member(moved, "right", "seat"), member(before, "right", "seat"));
  assert.deepEqual(read(owner, make(false, 2)), before);
});

function repeatCells(
  kind: "Stack" | "Spine" | "Court" | "Tiers",
  cells: AutoMovieEnvironmentSpace.ICells,
) {
  const common = { id: "row", cells };
  if (kind === "Stack") return AutoMovieEnvironmentStack.compose({ ...common, height: 3, links: [] });
  if (kind === "Spine") return AutoMovieEnvironmentSpine.compose({
    ...common, spacing: 2, course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 6 }] },
  });
  if (kind === "Court") return AutoMovieEnvironmentCourt.compose({
    ...common, radius: 5, middle: { name: "hub", frame: frame(0), space: cell },
  });
  return AutoMovieEnvironmentTiers.compose({ ...common, stage: bench, rise: 1, run: 2, sights: [] });
}

for (const kind of ["Stack", "Spine", "Court", "Tiers"] as const)
  test(kind + ".compose gives reused cells one positioning relation", () => {
    using owner = new AutoMovieCompiler();
    const make = (reused: boolean) => {
      const framed = { ...cells, frame: frame(18) };
      return repeatCells(kind, reused ? framed : cells);
    };
    const before = read(owner, make(false));
    const reused = make(true);
    assert.deepEqual(edited(owner, reused), before);
    const parent = kind === "Court" ? reused.children![0]!.space : reused;
    const row = parent.children!.find(({ name }) => name === "bay")!;
    assert.deepEqual(row.repeat?.keys, cells.keys);
    assert.equal(row.frame, undefined);
    assert.equal(row.place, undefined);
    assert.equal(before.placed.filter(({ path }) => path.includes("bay")).length, 3);
  });

function stagedRig(compiler: AutoMovieCompiler, space: IAutoMoviePartSpace) {
  const imported = compiler.replace([
    { type: "environment", id: "grounds", entries: [], space },
    {
      type: "staging", id: "ride", end: { type: "instant", id: "end" },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
      bodies: [{
        id: "platform", rig: { type: "reference", target: "environment", id: "grounds" },
        start: {
          in: { type: "world" },
          place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        fixed: true,
      }],
      statements: [{ type: "instant", id: "end", at: { type: "second", second: 1 } }],
    },
  ]);
  assert.ok(imported.success, JSON.stringify(!imported.success && imported.errors));
  const result = compiler.staging.compile({ staging: "ride" });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  const rig = result.value.motion.bodies.find(({ id }) => id === "platform")!.rig;
  return rig.rig;
}

function stagedLinks(compiler: AutoMovieCompiler, space: IAutoMoviePartSpace) {
  return stagedRig(compiler, space).links.map(({ id, solids }) => ({ id, solids: solids.map((solid) => solid.id) }));
}

test("Space.compose keeps stationary anchor IDs when an unrelated child starts riding", () => {
  using owner = new AutoMovieCompiler();
  const make = (moving: boolean) => AutoMovieEnvironmentSpace.compose({
    id: "yard",
    places: [
      bench,
      { ...bench, name: "bay/seat", frame: frame(5) },
      { ...bench, name: "bay%2Fseat", frame: frame(9) },
    ],
    children: [
      { name: "bay", frame: frame(2), space: cell },
      {
        name: "lift", frame: frame(15), space: cell,
        ...(moving && { ride: { part: ["seat"], port: "top" } as const }),
      },
    ],
  });
  const anchors = (compiler: AutoMovieCompiler, moving: boolean) => {
    const sites = stagedRig(compiler, make(moving)).sites ?? [];
    return sites.filter(({ id }) => id.startsWith("bay")).map(({ id, on }) => ({
      id, x: on.type === "link" ? on.frame.position.x : null,
    }));
  };
  const riding = anchors(owner, true);
  for (const [id, x] of [["bay/seat", 2], ["bay%2Fseat", 5], ["bay%252Fseat", 9]] as const)
    assert.deepEqual(riding.filter((one) => one.id === id), [{ id, x }]);
  assert.deepEqual(anchors(owner, false), riding);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(anchors(fresh, false), riding);
  assert.deepEqual(anchors(owner, true), riding);
});

test("Space.compose keeps a literal riding child distinct from a keyed bay", () => {
  using owner = new AutoMovieCompiler();
  const make = (name: string) => {
    const ride = { part: ["seat"], port: "top" } as const;
    const row = repeatCells("Stack", { ...cells, keys: ["a"], ride });
    return AutoMovieEnvironmentSpace.compose({
      id: "platform", places: [bench],
      children: [
        ...row.children!,
        { name, space: { type: "space", id: "single", places: [taller] }, frame: frame(6), ride },
        { name: "bay%2Fa", space: cell, frame: frame(12), ride },
      ],
    });
  };
  const before = stagedLinks(owner, make("side"));
  assert.equal(before.length, 4);
  const after = stagedLinks(owner, make("bay/a"));
  assert.deepEqual(after.map(({ id }) => id).sort(), ["bay%252Fa", "bay%2Fa", "bay/a", "ground"]);
  assert.deepEqual(after.map(({ solids }) => solids.length), [1, 1, 1, 1]);
  for (const name of ["bay/a", "bay%252Fa", "ground"])
    assert.deepEqual(after.find(({ id }) => id === name), before.find(({ id }) => id === name));
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(stagedLinks(fresh, make("bay/a")), after);
  assert.deepEqual(stagedLinks(owner, make("side")), before);
});

for (const kind of ["Stack", "Spine", "Court", "Tiers", "WorkLine"] as const)
  test(kind + ".compose resolves the carrying part and port of each child", () => {
    using owner = new AutoMovieCompiler();
    const make = (fault?: "part" | "port") => {
      const seat = fault === "part" ? "missing" : "seat";
      const ride: IAutoMoviePartSpace.IRide = {
        part: kind === "WorkLine" ? ["left", seat] : [seat],
        port: fault === "port" ? "missing" : "top",
      };
      if (kind === "WorkLine") return AutoMovieEnvironmentWorkLine.compose({
        id: "line", load: { name: "bay", space: cell, ride }, stations: [
          { cell: { name: "left", space: cell, frame: frame(2) }, wait: "wait" },
          { cell: { name: "right", space: cell, frame: frame(8) }, wait: "wait" },
        ],
      });
      const row = repeatCells(kind, { ...cells, keys: ["a", "b"], byKey: replacement, ride });
      return kind === "Stack" || kind === "Spine" ? { ...row, places: [bench] } : row;
    };
    const before = edited(owner, make());
    const riders = kind === "WorkLine" ? ["bay"] : kind === "Court" ? ["hub/bay/a", "hub/bay/b"] : ["bay/a", "bay/b"];
    const links = stagedLinks(owner, make());
    assert.equal(links.length, riders.length + 1, JSON.stringify(links));
    for (const name of riders) {
      const link = links.find(({ id }) => id === name);
      assert.equal(link?.solids.length, 1, JSON.stringify(links));
    }
    const bad = [edited(owner, make("part"), true), edited(owner, make("port"), true)];
    for (const [i, field] of (["part", "port"] as const).entries()) {
      const shot = bad[i]!;
      const parent = kind === "Court" ? ["space", "children", 0, "space"] : ["space"];
      const at = [...parent, "children", kind === "WorkLine" ? 2 : 0, "ride", field];
      const targets = field === "part" ? riders : [
        kind === "Court" ? "hub/seat" : kind === "WorkLine" ? "left/seat" : "seat",
      ];
      assert.deepEqual(shot.errors.map(({ segments }) => segments), targets.map(() => at), JSON.stringify(shot.errors));
      const prefix = kind === "Court" ? "hub/" : kind === "WorkLine" ? "left/" : "";
      const missing = field === "part" ? prefix + "missing" : "missing";
      for (const [j, target] of targets.entries()) {
        const reason = shot.errors[j]!.reason;
        assert.ok(reason.includes('"' + target + '"') && reason.includes('"' + missing + '"'), reason);
      }
      assert.deepEqual(shot.placed, before.placed);
      assert.deepEqual(shot.draws, before.draws);
      assert.deepEqual(shot.links, before.links);
    }
    assert.deepEqual(read(owner, make()), before);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(stagedLinks(fresh, make()), links);
    assert.deepEqual(stagedLinks(owner, make()), links);
  });

for (const kind of ["Stack", "Spine", "Court", "Tiers", "WorkLine"] as const)
  test(kind + ".compose keeps the child draw and dimensions when placing a reused child", () => {
    using owner = new AutoMovieCompiler();
    const unit: IAutoMoviePartSpace = {
      id: "module", type: "space",
      draw: {
        family: "platform", units: { rise: "m" },
        bands: { rise: { minimum: 0.5, maximum: 2, unit: "m", source: { type: "estimate", reason: "Post height" } } },
      },
      places: [{ ...bench, frame: { xyz: [0, { dimension: "rise" }, 0], xyzw: [0, 0, 0, 1] } }],
    };
    const make = (
      options: Pick<IAutoMoviePartSpace.IChildCommon, "scale" | "values" | "bindings" | "seed">,
      keys: readonly string[] = ["a", "b"],
      byKey?: AutoMovieEnvironmentSpace.ICells["byKey"],
    ) => {
      const child = { name: "bay", space: unit, frame: frame(18), ...options };
      if (kind === "WorkLine") return AutoMovieEnvironmentWorkLine.compose({
        id: "line", load: child, stations: [
          { cell: { name: "left", space: cell, frame: frame(2) }, wait: "wait" },
          { cell: { name: "right", space: cell, frame: frame(8) }, wait: "wait" },
        ],
      });
      return repeatCells(kind, { ...child, keys, byKey });
    };
    const first = (shot: Shot) => member(shot, ...(kind === "WorkLine" ? ["bay", "seat"] :
      kind === "Court" ? ["hub", "bay", "a", "seat"] : ["bay", "a", "seat"]));
    const start = edited(owner, make({ seed: 7 }));
    const changed = edited(owner, make({ seed: 19 }));
    assert.notEqual(first(start).frame.position.y, first(changed).frame.position.y);
    const baseline = edited(owner, make({ values: { rise: 1 } }));
    const given = first(baseline);
    const bound = first(edited(owner, make({ bindings: { rise: 1.5 } })));
    const scaled = first(edited(owner, make({ values: { rise: 1 }, scale: 2 })));
    assert.equal(bound.frame.position.y - given.frame.position.y, 0.5);
    assert.equal(scaled.frame.position.y - given.frame.position.y, 1);
    assert.equal(scaled.bounds!.max.y - scaled.bounds!.min.y, 1);
    assert.equal(given.bounds!.max.y - given.bounds!.min.y, 0.5);
    if (kind !== "WorkLine") {
      const keys = ["b", "a"];
      const path = (key: string) => kind === "Court" ? ["hub", "bay", key, "seat"] : ["bay", key, "seat"];
      const reversed = edited(owner, make({ seed: 7 }, keys));
      const floor = edited(owner, make({ values: { rise: 1 } }, keys));
      const rise = (shot: Shot, reference: Shot, key: string) =>
        member(shot, ...path(key)).frame.position.y - member(reference, ...path(key)).frame.position.y;
      for (const key of keys)
        assert.ok(Math.abs(rise(reversed, floor, key) - rise(start, baseline, key)) < 1e-12);
      const replaced = edited(owner, make({ seed: 7 }, keys, { b: { values: { rise: 1.5 } } }));
      assert.equal(rise(replaced, floor, "b"), 0.5);
      assert.deepEqual(first(replaced), first(reversed));
      assert.deepEqual(replaced.draws, reversed.draws);
    }
    assert.deepEqual(read(owner, make({ seed: 7 })), start);
  });

test("WorkLine.compose and Network.compose follow station edits and retain independent links", () => {
  using owner = new AutoMovieCompiler();
  const node = (key: Key) => ({ name: key, space: cell, frame: frame(xs[key]) });
  for (const keys of orders) {
    const stations = keys.map((key) => ({ cell: node(key), wait: "wait" }));
    const line = AutoMovieEnvironmentWorkLine.compose({
      id: "line", stations: [stations[0]!, stations[1]!, ...stations.slice(2)],
      load: { name: "load", by: ["seat", "mount"], space: { type: "space", id: "crate", places: [bench] } },
    });
    const network = AutoMovieEnvironmentNetwork.compose({ id: "network", nodes: keys.map(node), links: line.links! });
    for (const shot of [edited(owner, line), edited(owner, network)]) {
      assert.deepEqual(shot.placed.filter(({ path }) => path[0] !== "load").map(({ path }) => path[0]), keys);
      for (const key of keys) assert.equal(member(shot, key, "seat").frame.position.x, xs[key]);
      assert.equal(shot.links.length, keys.length - 1);
      assert.deepEqual(shot.links.map(({ connectorId }) => connectorId.split("/").at(-1)), keys.slice(1));
    }
    assert.equal(member(read(owner, line), "load", "seat").frame.position.x, xs[keys[0]]);
  }
  const net = AutoMovieEnvironmentNetwork.compose({
    id: "network", nodes: [node("a"), node("b"), node("c")], links: [
      { id: "open", from: ["a", "wait"], to: ["b", "wait"] },
      { id: "fault", from: ["a", "absent"], to: ["c", "wait"] },
    ],
  });
  const failed = edited(owner, net, true);
  assert.equal(failed.links.length, 2);
  assert.deepEqual(failed.errors.map(({ kind, segments }) => [kind, segments]),
    [["placement", ["links", "fault", "from"]]], JSON.stringify(failed.errors));
  assert.deepEqual(failed.warnings, []);
  const replace = (space: IAutoMoviePartSpace) => AutoMovieEnvironmentNetwork.compose({
    id: net.id, links: net.links!.slice(0, 1), nodes: [node("a"), { ...node("b"), space }, node("c")],
  });
  const before = edited(owner, replace(cell));
  assert.deepEqual(failed.links, before.links);
  assert.deepEqual(failed.placed, before.placed);
  assert.deepEqual(failed.draws, before.draws);
  const changed = edited(owner, replace({
    ...cell, places: [taller], ports: { wait: { anchor: ["tower", "mount"], accepts: "both" } },
  }));
  assert.deepEqual(member(changed, "a", "seat"), member(failed, "a", "seat"));
  assert.deepEqual(member(changed, "c", "seat"), member(before, "c", "seat"));
  assert.deepEqual(changed.placed.filter(({ path }) => path[0] === "b").map(({ path }) => path), [["b", "tower"]]);
  assert.equal(changed.links.length, 2);
  assert.deepEqual(read(owner, replace(cell)), before);
});

test("Track.trackedRideSpace handles keyed car and platform edits beside a missing way", () => {
  using owner = new AutoMovieCompiler();
  const make = (keys: readonly Key[], turn = false, platform = 0, missing = false) =>
    AutoMovieEnvironmentTrack.trackedRideSpace({
      id: "rail", cars: keys.map((key) => ({ name: key, part: box, rest: xs[key], way: missing && key === "a" ? "absent" : "main" })),
      ways: [{ id: "main", way: { direction: turn ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 } } }],
      platforms: [{ ...bench, frame: frame(platform) }],
    });
  for (const keys of orders) {
    const shot = edited(owner, make(keys));
    assert.deepEqual(shot.placed.map(({ path }) => path[0]), [...keys, "seat"]);
    for (const key of keys) assert.equal(member(shot, key).frame.position.z, xs[key]);
  }
  assert.equal(member(edited(owner, make(orders[0], true)), "a").frame.position.x, 2);
  assert.equal(member(edited(owner, make(orders[0], false, 3)), "seat").frame.position.x, 3);
  const bad = edited(owner, make(orders[0], false, 0, true), true);
  assert.ok(bad.errors.some(({ segments }) => segments.includes("way")));
  assert.equal(member(bad, "b").frame.position.z, 5);
});

test("Ground.compose adds a path and retains the named landmarks across edits", () => {
  using owner = new AutoMovieCompiler();
  const finish = { color: "#556677", roughness: 0.5 };
  const make = (keys: readonly Key[], path: boolean) => AutoMovieEnvironmentGround.compose({
    id: "yard", terrain: { width: 20, depth: 20, relief: { type: "plane" }, tolerance: 0.01, finish },
    paths: path ? [{
      id: "lane", width: 1, finish, grade: { margin: 0.5, cut: 0.5, fill: 0.5 },
      points: [{ type: "local", x: 3, z: 3 }, { type: "local", x: 3, z: 12 }],
    }] : [],
    landmarks: keys.map((key) => ({
      point: { id: key, at: { x: xs[key], z: 1 } }, by: ["foot"], content: { type: "object", model: { part: box } },
    })),
  });
  const before = read(owner, make(orders[0], false));
  for (const keys of orders) {
    const shot = edited(owner, make(keys, true));
    assert.deepEqual(shot.placed.filter(({ path }) => path[0] !== "ground").map(({ path }) => path[0]), keys);
    for (const key of keys) assert.equal(member(shot, key).frame.position.x, xs[key]);
    const result = owner.environment.compile({ id: "grounds", type: "environment", entries: [], space: make(keys, true) });
    assert.ok(result.success);
    const start = owner.environment.anchor({ environment: result.value, path: ["ground", "paths", "lane", "start"] });
    assert.ok(start.success);
    assert.equal(start.value.frame.position.z, 3);
  }
  assert.deepEqual(read(owner, make(orders[0], false)), before);
});
