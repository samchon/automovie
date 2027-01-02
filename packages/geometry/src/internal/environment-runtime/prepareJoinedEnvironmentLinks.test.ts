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
    const request = { from: "room/a", to: "room/c", state };
    const indexed = prepared.graphAt(request);
    assert.equal(prepared.graphAt(request).outgoing, indexed.outgoing);
    assert.deepEqual(AutoMovieGeometryEnvironment.routeJoinedSpaces({
      joined: indexed, from: request.from, to: request.to,
    }), prepared.routeAt(request));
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
    reads = 0;
    const path = { from: "a0/door", to: "b0/door" };
    const open = prepared.graphAt({ ...path, state });
    assert.equal(reads, 2);
    assert.deepEqual([...open.dynamicOutgoing!.keys()].sort(), [path.from, path.to]);
    const closed = prepared.graphAt({ ...path, state: { ...state, controlValue: () => 0 } });
    assert.equal(open.outgoing, closed.outgoing);
    assert.equal(closed.dynamicOutgoing!.size, 0);
    assert.deepEqual(closed.refusals.map(({ linkId, kind }) => [linkId, kind]), [["0", "control"]]);
    assert.equal(AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined: closed, ...path }).reachable, false);
    assert.deepEqual(AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined: open, ...path }).connectors, ["0"]);
    assert.deepEqual(prepared.graphAt({ ...path, state }).dynamicOutgoing, open.dynamicOutgoing);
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

it("graphAt refuses nonfinite and adjacent closed controls without poisoning the next instant", () => {
  const props = { spaces: [], links: [link("gate", "a", "b")] };
  const prepared = prepare(props);
  const path = { from: "a/door", to: "b/door" };
  for (const value of [1, NaN, -Infinity, Infinity, 1 - Number.EPSILON / 2, 1 + Number.EPSILON, 1]) {
    let reads = 0;
    const state = {
      portFrame: (id: string) => frame(id === "a" ? 0 : 1),
      controlValue: () => { ++reads; return value; },
    };
    const joined = prepared.graphAt({ ...path, state });
    assert.equal(reads, 1);
    assert.deepEqual(joined.refusals.map(({ linkId, kind, measured }) => [linkId, kind, measured]),
      value === 1 ? [] : [["gate", "control", Number.isFinite(value) ? value : null]]);
    assert.equal(AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined, ...path }).reachable, value === 1);
    assert.deepEqual(joined, prepare(props).graphAt({ ...path, state }));
  }
});

it("graphAt separates exact reach from a sub-ulp excess in either direction", () => {
  const props = { spaces: [], links: [{ ...link("gate", "a", "b"), reach: 1 }] };
  const prepared = prepare(props);
  // A transverse component of 2^-30 adds 2^-60 to the square, even when the length rounds to one.
  for (const [x, z, open] of [
    [1, 0, true], [1, 2 ** -30, false], [1 - 2 ** -53, 2 ** -30, true], [1 + 2 ** -52, 0, false], [1, 0, true],
  ] as const) {
    const state = {
      portFrame: (id: string) => id === "a" ? frame(0) : environmentFrame({ x, y: 0, z }),
      controlValue: () => 1,
    };
    for (const [from, to] of [["a/door", "b/door"], ["b/door", "a/door"]] as const) {
      const request = { state, from, to, includeGlobalRefusals: true };
      const joined = prepared.graphAt(request);
      assert.deepEqual(joined.refusals.map(({ linkId, kind, limit }) => [linkId, kind, limit]),
        open ? [] : [["gate", "reach", 1]]);
      assert.equal(AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined, from, to }).reachable, open);
      assert.equal(prepared.routeAt(request).reachable, open);
      assert.equal(prepare(props).at(state).route(from, to).reachable, open);
    }
  }
});

it("graphAt distinguishes rounded sill and horizontal gap excesses in refusal order", () => {
  const props = {
    spaces: [], links: [link("gate", "a", "b")],
    body: { width: 0.5, height: 1, maxStepHeight: 1, maxGap: 1 },
  };
  const prepared = prepare(props);
  for (const [dy, z, reasons] of [
    [0, 0, []], [2 ** -55, 0, ["sill"]], [0, 2 ** -30, ["gap"]],
    [2 ** -55, 2 ** -30, ["sill", "gap"]], [0, 0, []],
  ] as const) {
    // The exact rise is 1 + dy. The horizontal square is 1 + z².
    const state = {
      portFrame: (id: string) => environmentFrame(id === "a" ? { x: 0, y: -dy, z: 0 } : { x: 1, y: 1, z }),
      controlValue: () => 1,
    };
    for (const [from, to] of [["a/door", "b/door"], ["b/door", "a/door"]] as const) {
      const request = { state, from, to, includeGlobalRefusals: true };
      const joined = prepared.graphAt(request);
      assert.deepEqual(joined.refusals.map(({ linkId, kind, limit }) => [linkId, kind, limit]),
        reasons.map((kind) => ["gate", kind, 1]));
      assert.equal(AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined, from, to }).reachable, !reasons.length);
      assert.deepEqual(prepared.routeAt(request), prepare(props).at(state).route(from, to));
    }
  }
});

it("graphAt keeps literal occurrence and portal pairs distinct across a slash", () => {
  for (const same of [true, false, true]) for (const reversed of [false, true]) {
    const first = link("first", "start", "ship/deck");
    const second = same ? link("second", "ship/deck", "end") :
      { ...link("second", "ship", "end"), fromPortal: "deck/door" };
    const links = reversed ? [second, first] : [first, second];
    const prepared = prepare({ spaces: [], links });
    const reads: string[][] = [];
    const state = {
      portFrame(occurrence: string, portal: string) {
        reads.push([occurrence, portal]);
        return frame(occurrence === "start" ? 0 : occurrence === "end" ? 3 : occurrence === "ship" ? 2 : 1);
      },
      controlValue: () => 1,
    };
    for (const [from, to] of [["start/door", "end/door"], ["end/door", "start/door"]] as const) {
      reads.length = 0;
      const joined = prepared.graphAt({ from, to, state });
      const result = AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined, from, to });
      const expected = same ? ["first", "second"] : [];
      assert.deepEqual(result.connectors, from === "start/door" ? expected : expected.reverse());
      assert.equal(result.reachable, same);
      assert.deepEqual(result.refusals, []);
      const pairs = [["start", "door"], ["ship/deck", "door"], ["end", "door"]];
      if (!same) pairs.push(["ship", "deck/door"]);
      assert.deepEqual(reads.sort(), pairs.sort());
      assert.deepEqual(prepared.at(state).route(from, to), result);
    }
  }
});

it("graphAt refuses ambiguous raw endpoints before state reads and preserves global refusal order", () => {
  const raw = "ship/deck/door";
  const portal = { id: "door", spaceId: "room", kind: "opening" as const, frame: frame(1), width: 2, height: 3 };
  const prepared = prepare({
    spaces: [{ occurrenceId: "ship/deck", graph: { portals: [portal], links: [] } }],
    links: [link("first", "start", "ship/deck"),
      { ...link("second", "ship", "end"), fromPortal: "deck/door" },
      link("last", "ship%00", "end")],
  });
  const first = prepared.portalId("ship/deck", "door");
  const second = prepared.portalId("ship", "deck/door");
  assert.ok(first && second);
  assert.notEqual(first, second);
  assert.equal(prepared.portalId("ship%00", "door"), "ship%00/door");
  assert.equal(prepared.portalId("unknown", "door"), undefined);
  assert.equal(prepared.isAmbiguousPortalId(raw), true);
  for (const id of [first, second, "start/door", "missing"]) assert.equal(prepared.isAmbiguousPortalId(id), false);
  const state = { portFrame: () => frame(2), controlValue: () => 0 };
  for (const [from, to] of [[raw, raw], [raw, "end/door"], ["start/door", raw]] as const) {
    const request = { from, to, get state(): typeof state { return assert.fail("read ambiguous state"); } };
    assert.equal(prepared.routeAt(request).reachable, false);
    const joined = prepared.graphAt(request);
    assert.deepEqual(joined.refusals, []);
    assert.equal(AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined, from, to }).reachable, false);
    const global = prepared.routeAt({ from, to, state, includeGlobalRefusals: true });
    assert.deepEqual(global, prepared.at(state).route(from, to));
    assert.deepEqual(global.refusals.map((r) => r.linkId), ["first", "second", "last"]);
  }
  const open = { ...state, controlValue: () => 1 };
  assert.equal(prepared.routeAt({ from: "start/door", to: first, state: open }).reachable, true);
  assert.equal(prepared.routeAt({ from: "start/door", to: second, state: open }).reachable, false);
});

it("routeJoinedSpaces distinguishes overflow-only travel from disconnection and takes a finite alternative", () => {
  const limit = Number.MAX_VALUE;
  const state = {
    portFrame: (id: string) => frame(id === "a" ? 0 : id === "b" ? limit * 0.75 : limit / 4),
    controlValue: () => 1,
  };
  const from = "a/door", to = "c/door";
  const first = link("first", "a", "b");
  const second = link("second", "b", "c");
  const read = (links: AutoMovieGeometryEnvironment.IJoinedLinkDeclaration[]) => {
    const prepared = prepare({ spaces: [], links });
    const joined = prepared.graphAt({ state, from, to });
    const answer = AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined, from, to });
    assert.deepEqual(answer, prepared.routeAt({ state, from, to }));
    assert.deepEqual(answer, prepared.at(state).route(from, to));
    const instant = AutoMovieGeometryEnvironment.joinEnvironmentLinks({ spaces: [], links, state });
    assert.deepEqual(instant.route(from, to), answer);
    assert.deepEqual(instant.refusals, []);
    return answer;
  };
  const isolated = read([first, link("other", "d", "c")]);
  assert.equal(isolated.reachable, false);
  assert.deepEqual(isolated.refusals, []);
  const finite = read([first, second, link("short", "a", "c")]);
  assert.equal(finite.reachable, true);
  assert.deepEqual(finite.connectors, ["short"]);
  assert.equal(finite.length, limit / 4);
  assert.deepEqual(finite.refusals, []);
  // The two open legs total 5/4 of the largest finite length. The graph
  // still connects both ends even though no binary64 distance can express it.
  const over = read([first, second]);
  assert.deepEqual(over.refusals.map(({ kind, measured, limit }) => [kind, measured, limit]),
    [["length", null, Number.MAX_VALUE]]);
});

it("routeJoinedSpaces replaces an overflowing predecessor before settling the goal", () => {
  // The path through b reaches the queue first at 2U + 7U. The path through
  // d costs 4U + U and must replace it before the goal leaves the queue.
  const unit = 2 ** 1021;
  const units: Record<string, number> = { a: 0, b: 2, c: -5, d: -4 };
  const state = {
    portFrame: (id: string) => frame(units[id]! * unit),
    controlValue: () => 1,
  };
  const prepared = prepare({ spaces: [], links: [
    link("ab", "a", "b"), link("bc", "b", "c"),
    link("ad", "a", "d"), link("dc", "d", "c"),
  ] });
  const from = "a/door", to = "c/door";
  const joined = prepared.graphAt({ state, from, to });
  const result = AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined, from, to });
  assert.deepEqual(result, {
    reachable: true, portals: [from, "d/door", to], connectors: ["ad", "dc"],
    length: 5 * unit, edgesRead: 6, refusals: [],
  });
  assert.deepEqual(prepared.routeAt({ state, from, to }), result);
  assert.deepEqual(prepared.at(state).route(from, to), result);
});

it("routeJoinedSpaces separates a dead-end overflow from global link refusals", () => {
  const prepared = prepare({ spaces: [], links: [
    link("ab", "a", "b"), link("bc", "b", "c"), link("de", "d", "e"),
    link("absent", "x", "y"),
  ] });
  const reads: string[] = [];
  const state = {
    portFrame: (id: string) => {
      reads.push(id);
      return id === "x" ? undefined : frame(id === "b" ? Number.MAX_VALUE : 0);
    },
    controlValue: () => 1,
  };
  const request = { state, from: "a/door", to: "e/door" };
  const disconnected = {
    reachable: false, portals: [], connectors: [], length: 0, edgesRead: 4, refusals: [],
  };
  assert.deepEqual(prepared.routeAt(request), disconnected);
  assert.deepEqual(reads, ["a", "b", "c", "d", "e"]);
  const global = prepared.routeAt({ ...request, includeGlobalRefusals: true });
  assert.deepEqual(global, prepared.at(state).route(request.from, request.to));
  assert.deepEqual(global.refusals.map((row) => [row.linkId, row.kind]), [["absent", "missing-port"]]);
  assert.deepEqual(prepared.routeAt(request), disconnected);
});

it("routeJoinedSpaces keeps MAX finite and isolates overflow findings on reuse", () => {
  const state = {
    portFrame: (id: string) => frame(id === "b" ? Number.MAX_VALUE : 0),
    controlValue: () => 1,
  };
  const prepared = prepare({ spaces: [], links: [
    link("ab", "a", "b"), link("bc", "b", "c"),
    { ...link("closed", "a", "c"), control: { name: "open", min: 0, max: 0 } },
  ] });
  const from = "a/door", to = "c/door";
  const joined = prepared.graphAt({ state, from, to });
  const original = joined.refusals.slice();
  assert.deepEqual(original.map((row) => [row.linkId, row.kind]), [["closed", "control"]]);
  const instant = prepared.at(state);
  for (const goal of [to, "b/door", to]) {
    const result = AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined, from, to: goal });
    assert.deepEqual(result, instant.route(from, goal));
    if (goal === to) {
      assert.deepEqual(result, {
        reachable: false, portals: [], connectors: [], length: 0, edgesRead: 3,
        refusals: [...original, {
          linkId: "", kind: "length", measured: null, limit: Number.MAX_VALUE,
          message: "Travel from a/door to c/door exceeds the representable length.",
        }],
      });
      assert.deepEqual(prepared.routeAt({ state, from, to }), result);
    } else {
      assert.deepEqual(result, {
        reachable: true, portals: [from, goal], connectors: ["ab"],
        length: Number.MAX_VALUE, edgesRead: 1, refusals: original,
      });
    }
    assert.deepEqual(joined.refusals, original);
  }
});
