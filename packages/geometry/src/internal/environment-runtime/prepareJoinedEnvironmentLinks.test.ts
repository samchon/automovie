import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { environmentFrame } from "./environmentFrame";

const prepare = AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks;

it("checks internal sections behind wide portals and routes around a blocked aisle", () => {
  const portals = ["a", "b", "c"].map((id, i) => ({
    id, spaceId: id, kind: "opening" as const, frame: frame(i), width: 1.2, height: 3,
  }));
  function aisle(from: number, to: number, width: number, height: number = 2) {
    return {
      from: portals[from]!.id, to: portals[to]!.id, connectorId: String(from) + to, fixtureId: null, length: to - from,
      sections: [{
        kind: "level" as const, width, height, surfaceId: "deck", spaceId: "floor", availableStart: null,
        points: [frame(from).position, frame(to).position] as const,
      }],
    };
  }
  const body = { width: 0.8, height: 2, maxGap: 0.1, maxStepHeight: 0.1 };
  const state = { portFrame: () => undefined };
  for (const [width, height, reason] of [
    [0.6, 2, "width"], [0.8 - Number.EPSILON / 2, 2, "width"],
    [0.8, 2 - Number.EPSILON, "height"], [0.8, 2, null],
  ] as const) {
    const graph = { portals, links: [aisle(0, 2, width, height), aisle(0, 1, 1), aisle(1, 2, 1)] };
    const prepared = prepare({ spaces: [{ occurrenceId: "room", graph }], links: [], body });
    const joined = prepared.at(state);
    const result = joined.route("room/a", "room/c");
    assert.deepEqual(result.connectors, reason ? ["room/01", "room/12"] : ["room/02"]);
    assert.deepEqual(result.refusals.map((r) => [r.linkId, r.kind]), reason ? [["room/02", reason]] : []);
    assert.deepEqual(prepared.routeAt({ from: "room/a", to: "room/c", state }), result);
  }
});

it("keeps a sub-ulp gap excess and a suspended seam in joined refusals", () => {
  const portals = ["a", "b"].map((id, i) => ({
    id, spaceId: id, kind: "opening" as const, frame: frame(i), width: 1, height: null,
  }));
  const start = frame(0).position;
  const corner = frame(1).position;
  const section = {
    kind: "level" as const, width: 1, height: null, spaceId: "air", surfaceId: null,
    support: "none" as const, availableStart: null, points: [start, corner] as const,
  };
  const state = { portFrame: () => undefined };
  for (const z of [0, Number.EPSILON / 4, 0.5]) {
    const end = { ...corner, z };
    const last = { ...section, points: [corner, end] as const };
    for (const surfaceId of [null, "landing"]) {
      const seam = { ...section, support: "floor" as const, surfaceId, points: [corner, corner] as const };
      const graph = { portals, links: [{
        connectorId: "leap", from: "a", to: "b", length: 1 + z, fixtureId: null,
        sections: [section, seam, last],
      }] };
      const prepared = prepare({
        spaces: [{ occurrenceId: "pit", graph }], links: [],
        body: { width: 1, height: 1, maxGap: 1 },
      });
      const result = prepared.routeAt({ state, from: "pit/a", to: "pit/b" });
      assert.deepEqual(result, prepared.at(state).route("pit/a", "pit/b"));
      assert.equal(result.reachable, surfaceId !== null || z === 0);
      if (!result.reachable) assert.deepEqual(result.refusals.map((r) => [r.kind, r.measured, r.limit]),
        [["gap", z === 0.5 ? 1.5 : 1 + Number.EPSILON, 1]]);
    }
  }
});

it("qualifies local sites per occurrence and reverses moving port holds", () => {
  const local = {
    portals: ["a", "b"].map((id, i) => ({
      id, spaceId: id, kind: "opening" as const, frame: frame(i), width: 1, height: null,
    })),
    links: [{
      from: "a", to: "b", connectorId: "steps", fixtureId: null, length: 1,
      sections: [{
        kind: "level" as const, width: 1, height: null, surfaceId: null, spaceId: "aisle", availableStart: null,
        points: [frame(0).position, frame(1).position] as const, support: "holds" as const,
        sites: ["low", "high"].map((site) => ({ thing: ["rail"] as const, site })),
      }],
    }],
  };
  const props = {
    spaces: ["car", "platform"].map((occurrenceId) => ({ occurrenceId, graph: local })),
    links: [{ id: "gap", fromOccurrence: "car", fromPortal: "b", toOccurrence: "platform", toPortal: "a", support: "holds" as const }],
  };
  const state = { portFrame: () => undefined };
  const instant = prepare(props).at(state);
  const joined = AutoMovieGeometryEnvironment.joinEnvironmentLinks({ ...props, state });
  assert.deepEqual(instant.graph.links, joined.graph.links);
  assert.deepEqual(instant.graph.links.map((edge) => edge.sections[0]!.sites?.map(({ thing, site }) => [...thing, site])), [
    [["car", "rail", "low"], ["car", "rail", "high"]],
    [["platform", "rail", "low"], ["platform", "rail", "high"]],
    [["car", "b"], ["platform", "a"]],
    [["platform", "a"], ["car", "b"]],
  ]);
  assert.deepEqual(local.links[0]!.sections[0]!.sites[0]!.thing, ["rail"]);
});

function frame(x: number): IAutoMovieRigidTransform {
  return environmentFrame({ x, y: 0, z: 0 });
}

function link(id: string, from: string, to: string): AutoMovieGeometryEnvironment.IJoinedLinkDeclaration {
  return {
    id, fromOccurrence: from, fromPortal: "door", toOccurrence: to, toPortal: "door",
    control: { name: "open", min: 1, max: 1 },
  };
}

it("forwards the whole crossing duration on both directed edges", () => {
  const state = { portFrame: (id: string) => frame(id === "a" ? 0 : 3), controlValue: () => 1 };
  for (const duration of [undefined, 0, 2, 2.01, undefined]) {
    const spec = { ...link("gate", "a", "b"), ...(duration !== undefined && { duration }) };
    const props = { spaces: [], links: [spec] };
    for (const graph of [prepare(props).at(state).graph, AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      ...props, state,
    }).graph]) {
      assert.deepEqual(graph.links.map((edge) => [edge.from, edge.to, edge.length, edge.duration]), [
        ["a/door", "b/door", 3, duration], ["b/door", "a/door", 3, duration],
      ]);
      assert.ok(graph.links.every((edge) => ("duration" in edge) === (duration !== undefined)));
    }
  }
});

it("counts independent route pairs beyond 64, reversed, repeated and joined", () => {
  for (const n of [65, 130]) {
    const links = Array.from({ length: n }, (_, i) => link(String(i), "a" + i, "b" + i));
    const prepared = prepare({ spaces: [], links });
    let reads: number = 0;
    const state = {
      portFrame: (id: string) => { ++reads; return frame(id.startsWith("a") ? 0 : 1); },
      controlValue: () => 1,
    };
    for (let i: number = 0; i < n; ++i) {
      const a: string = "a" + i + "/door";
      const b: string = "b" + i + "/door";
      for (const [from, to] of [[a, b], [b, a], [a, b]] as const) {
        const result = prepared.routeAt({ state, from, to });
        assert.deepEqual(result, {
          reachable: true, portals: [from, to], connectors: [String(i)],
          length: 1, edgesRead: 1, refusals: [],
        });
      }
    }
    assert.equal(reads, n * 3 * 2);
    const from: string = "a0/door";
    const to: string = "b1/door";
    const blocked = { ...state, controlValue: () => 0 };
    const refused = prepared.routeAt({ state: blocked, from, to });
    assert.equal(refused.reachable, false);
    assert.deepEqual(refused.refusals.map((r) => [r.linkId, r.kind]), [["0", "control"], ["1", "control"]]);
    reads = 0;
    const global = prepared.routeAt({ state: blocked, from, to, includeGlobalRefusals: true });
    assert.equal(reads, n * 2);
    assert.deepEqual(global.refusals.map((r) => r.linkId), links.map((l) => l.id));
    const joined = prepare({ spaces: [], links: [...links, link("bridge", "b0", "a1")] });
    const changed = joined.routeAt({ state, from, to });
    assert.deepEqual(changed.connectors, ["0", "bridge", "1"]);
    assert.equal(changed.length, 3);
    assert.equal(prepared.routeAt({ state, from, to }).reachable, false);
  }
});

it("shares port and control reads only within an instant and keeps wide route ties stable", () => {
  for (const n of [16, 32]) {
    const links = Array.from({ length: n }, (_, i) => link(String(i), "origin", String(i)));
    const prepared = prepare({ spaces: [], links });
    let frames: number = 0;
    let controls: number = 0;
    let open: number = 1;
    const state = {
      portFrame: (id: string) => { ++frames; return frame(id === "origin" ? 0 : Number(id) + 1); },
      controlValue: () => { ++controls; return open; },
    };
    const instant = prepared.at(state);
    const from: string = "origin/door";
    const to: string = String(n - 1) + "/door";
    for (let i: number = 0; i < 3; ++i) {
      assert.deepEqual(instant.route(from, to), {
        reachable: true, length: n, edgesRead: n + n - 1, portals: [from, to],
        connectors: [String(n - 1)], refusals: [],
      });
    }
    assert.deepEqual([frames, controls], [n + 1, 1]);
    assert.equal(instant.graph.links.length, 2 * n);
    assert.equal(instant.graph.links, instant.graph.links);
    assert.equal(instant.graph.portals.length, n + 1);
    open = 0;
    const closed = prepared.at(state);
    assert.equal(closed.route(from, to).reachable, false);
    assert.equal(closed.refusals.length, n);
    assert.equal(instant.route(from, to).length, n);
    assert.deepEqual([frames, controls], [2 * (n + 1), 2]);
    open = 1;
    const fresh = AutoMovieGeometryEnvironment.joinEnvironmentLinks({ spaces: [], links, state });
    assert.deepEqual(fresh.route(from, to), instant.route(from, to));
    assert.deepEqual([frames, controls], [3 * (n + 1), 3]);
  }
  const tied = prepare({ spaces: [], links: [
    link("first", "a", "z"), link("second", "a", "b"),
    link("late", "b", "c"), link("early", "z", "c"),
  ] });
  const result = tied.routeAt({
    from: "a/door", to: "c/door",
    state: { portFrame: (id) => frame(id === "a" ? 0 : id === "c" ? 2 : 1), controlValue: () => 1 },
  });
  assert.deepEqual(result.connectors, ["first", "early"]);
  assert.equal(result.length, 2);
});

it("rejects a removed equal route endpoint and keeps a declared equal endpoint free", () => {
  let reads: number = 0;
  const state = { portFrame: () => { ++reads; return undefined; } };
  const prepared = prepare({
    spaces: [{ occurrenceId: "a", graph: {
      portals: [{ id: "door", spaceId: "hall", kind: "opening", frame: frame(0), width: 1, height: null }],
      links: [],
    } }],
    links: [link("other", "b", "c"), link("second", "b", "d")],
  });
  for (const id of ["gone/door", "a/door"]) {
    const result = prepared.routeAt({ from: id, to: id, state });
    assert.equal(result.reachable, id === "a/door");
    assert.deepEqual(result.portals, result.reachable ? [id] : []);
    assert.equal(result.length, 0);
    assert.deepEqual(result.refusals, []);
  }
  assert.equal(reads, 0);
  const instant = prepared.at(state);
  assert.equal(reads, 3);
  assert.equal(instant.route("gone/door", "gone/door").reachable, false);
  assert.equal(instant.route("a/door", "a/door").reachable, true);
  assert.deepEqual(prepared.routeAt({
    from: "gone/door", to: "gone/door", state, includeGlobalRefusals: true,
  }), instant.route("gone/door", "gone/door"));
});
