import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieMedium,
  IAutoMoviePartSpace,
  IAutoMovieRigidTransform,
  IAutoMovieRoutePlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ICompiledWaterBody } from "../internal/environment-runtime/ICompiledWaterBody";
import { buildEnclosedRegion } from "../internal/environment-runtime/buildEnclosedRegion";
import { environmentFrame } from "../internal/environment-runtime/environmentFrame";
import { createWaveLaw } from "../internal/test/water/createWaveLaw";
import { AutoMovieGeometryEnvironment } from "./AutoMovieGeometryEnvironment";

test.each([8, 16])("locates %i keyed spaces in one declaration scan and follows replacement sources", (count) => {
  const keys = Array.from({ length: count }, (_, i) => "bay/" + i);
  const empty: IAutoMoviePartSpace = { type: "space", id: "cell", places: [] };
  const relation = { type: "grid", columns: count, stepX: 4, stepZ: 4 } as const;
  const replacement: IAutoMoviePartSpace = {
    ...empty, children: [{ name: "tier", space: empty, repeat: { count: 3, keyPrefix: "row/", relation } }],
  };
  const selected = keys[1]!;
  function inspect(order: readonly string[], shared: boolean): number {
    let reads = 0;
    const measured = order.map((key) => key);
    for (const [i, key] of order.entries())
      Object.defineProperty(measured, i, { get() { ++reads; return key; } });
    const root: IAutoMoviePartSpace = {
      type: "space", id: "hall", places: [], children: [{
        name: "aisle", space: empty,
        repeat: { keys: measured, relation, byKey: { [selected]: { space: replacement } } },
      }],
    };
    const prepare = () => AutoMovieGeometryEnvironment.preparePlacementIterations(root);
    const read = prepare();
    assert.equal(reads, 0);
    for (const [ordinal, key] of order.entries()) {
      const source: (string | number)[] = ["space"];
      const at = shared ? read : prepare();
      if (key === selected) {
        assert.deepEqual(at(["aisle", key, "tier", "row/2"], source), [ordinal, 2]);
        assert.deepEqual(source, ["space", "children", 0, "repeat", "byKey", selected, "space", "children", 0, "space"]);
      } else {
        assert.deepEqual(at(["aisle", key], source), [ordinal]);
        assert.deepEqual(source, ["space", "children", 0, "space"]);
      }
    }
    return reads;
  }
  for (const order of [keys, [...keys].reverse(), keys]) {
    assert.ok(inspect(order, true) <= count);
    assert.ok(inspect(order, false) > count);
  }
});

function makeCubeFaces(cx: number, cy: number, cz: number, side: number): readonly IAutoMovieEnvironmentRoomFace[] {
  const h: number = side * 0.5;
  const x0: number = cx - h;
  const x1: number = cx + h;
  const y0: number = cy - h;
  const y1: number = cy + h;
  const z0: number = cz - h;
  const z1: number = cz + h;
  const empty = { holes: [], material: null, behind: null, openings: [] } as const;
  return [
    { id: "floor", kind: "floor", normal: { x: 0, y: 1, z: 0 }, ...empty, outline: [{ x: x0, y: y0, z: z0 }, { x: x1, y: y0, z: z0 }, { x: x1, y: y0, z: z1 }, { x: x0, y: y0, z: z1 }] },
    { id: "ceiling", kind: "ceiling", normal: { x: 0, y: -1, z: 0 }, ...empty, outline: [{ x: x0, y: y1, z: z0 }, { x: x0, y: y1, z: z1 }, { x: x1, y: y1, z: z1 }, { x: x1, y: y1, z: z0 }] },
    { id: "west", kind: "wall", normal: { x: 1, y: 0, z: 0 }, ...empty, outline: [{ x: x0, y: y0, z: z0 }, { x: x0, y: y0, z: z1 }, { x: x0, y: y1, z: z1 }, { x: x0, y: y1, z: z0 }] },
    { id: "east", kind: "wall", normal: { x: -1, y: 0, z: 0 }, ...empty, outline: [{ x: x1, y: y0, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x1, y: y1, z: z1 }, { x: x1, y: y0, z: z1 }] },
    { id: "south", kind: "wall", normal: { x: 0, y: 0, z: 1 }, ...empty, outline: [{ x: x0, y: y0, z: z0 }, { x: x0, y: y1, z: z0 }, { x: x1, y: y1, z: z0 }, { x: x1, y: y0, z: z0 }] },
    { id: "north", kind: "wall", normal: { x: 0, y: 0, z: -1 }, ...empty, outline: [{ x: x0, y: y0, z: z1 }, { x: x1, y: y0, z: z1 }, { x: x1, y: y1, z: z1 }, { x: x0, y: y1, z: z1 }] },
  ];
}

function makeRoom(spaceId: string, ox: number, onRead?: () => void): AutoMovieGeometryEnvironment.IRoomRegionDescriptor {
  const faces = makeCubeFaces(ox + 2, 2, 2, 4);
  return {
    spaceId,
    path: [spaceId],
    bounds: { min: { x: ox, y: 0, z: 0 }, max: { x: ox + 4, y: 4, z: 4 } },
    get faces() {
      onRead?.();
      return faces;
    },
    openSides: [],
  };
}

function makeGraph(prefix: string, x0: number): IAutoMovieEnvironmentRouteGraph {
  const fA = environmentFrame({ x: x0, y: 0, z: 0 });
  const fB = environmentFrame({ x: x0 + 2, y: 0, z: 0 });
  return {
    portals: [
      { id: "a", spaceId: prefix, kind: "opening", frame: fA, width: 1.2, height: 2.2 },
      { id: "b", spaceId: prefix, kind: "opening", frame: fB, width: 1.2, height: 2.2 },
    ],
    links: [
      {
        connectorId: "walk",
        from: "a",
        to: "b",
        length: 2,
        fixtureId: null,
        sections: [{ kind: "level", width: 1.2, height: 2.2, spaceId: prefix, surfaceId: null, availableStart: null, points: [fA.position, fB.position] }],
      },
      {
        connectorId: "walk",
        from: "b",
        to: "a",
        length: 2,
        fixtureId: null,
        sections: [{ kind: "level", width: 1.2, height: 2.2, spaceId: prefix, surfaceId: null, availableStart: null, points: [fB.position, fA.position] }],
      },
    ],
  };
}

describe("AutoMovieGeometryEnvironment public API", (): void => {
  test("install, evaluateSights, checkBackdropDistance, bindPartSpaceQuantities, expandPartSpaceRepeat, and prepareLoadedDeck (ground + route)", (): void => {
    // 1. install registers environment queries once into caller-owned registry.
    const names: string[] = [];
    const registry: IAutoMovieCompilerRegistry = {
      register(definition) {
        names.push(definition.name);
        return (context, key) => definition.execute(context, key);
      },
    };
    const installed = AutoMovieGeometryEnvironment.install(registry);
    assert.ok(installed !== null && names.length > 0);

    // 2. evaluateSights performs zero region lookups when demands is empty, and preserves edit/undo parity.
    let regionReads: number = 0;
    const emptySights = AutoMovieGeometryEnvironment.evaluateSights({
      demands: [],
      resolveRegion: () => {
        ++regionReads;
        return null;
      },
    });
    assert.deepEqual(emptySights, []);
    assert.equal(regionReads, 0);

    const sightRes = (z: number) =>
      AutoMovieGeometryEnvironment.evaluateSights({
        demands: [{ id: "view", from: ["a"], to: ["b"], bound: "at-least", share: 0.5 }],
        resolveRegion: (p) =>
          p[0] === "a"
            ? { spaceId: null, center: { x: 0, y: 1.5, z: 0 }, bounds: { min: { x: 0, y: 1.5, z: 0 }, max: { x: 0, y: 1.5, z: 0 } } }
            : { spaceId: null, center: { x: 0, y: 1.5, z }, bounds: { min: { x: -0.5, y: 1, z }, max: { x: 0.5, y: 2, z } } },
        gridSize: 4,
      });
    const sA = sightRes(5);
    const sEdit = sightRes(10);
    assert.deepEqual(sightRes(5), sA);
    assert.equal(sA[0]!.share, 1);
    assert.equal(sEdit[0]!.share, 1);

    // 3. checkBackdropDistance edit/undo parity.
    const bdA = AutoMovieGeometryEnvironment.checkBackdropDistance({
      bounds: { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 2, z: 1 } },
      minimumViewingDistance: 2,
      samples: [{ time: 0, position: { x: 0, y: 1, z: 4 } }, { time: 1, position: { x: 0, y: 1, z: 5 } }],
    });
    assert.equal(bdA.ok, true);
    const bdClose = AutoMovieGeometryEnvironment.checkBackdropDistance({
      bounds: { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 2, z: 1 } },
      minimumViewingDistance: 2,
      samples: [{ time: 0, position: { x: 0, y: 1, z: 1.5 } }, { time: 1, position: { x: 0, y: 1, z: 5 } }],
    });
    assert.equal(bdClose.ok, false);
    assert.deepEqual(
      AutoMovieGeometryEnvironment.checkBackdropDistance({
        bounds: { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 2, z: 1 } },
        minimumViewingDistance: 2,
        samples: [{ time: 0, position: { x: 0, y: 1, z: 4 } }, { time: 1, position: { x: 0, y: 1, z: 5 } }],
      }),
      bdA,
    );

    // 4. bindPartSpaceQuantities idempotence + expandPartSpaceRepeat edit/undo.
    const space: IAutoMoviePartSpace = { type: "space", id: "hall", places: [] };
    const bound1 = AutoMovieGeometryEnvironment.bindPartSpaceQuantities(space);
    const bound2 = AutoMovieGeometryEnvironment.bindPartSpaceQuantities(bound1.space);
    assert.equal(bound1.errors.length, 0);
    assert.deepEqual(bound2.space, bound1.space);

    const repA = AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
      count: 4,
      keyPrefix: "bay",
      relation: { type: "grid", columns: 2, stepX: 1, stepZ: 1 },
    });
    const repEdit = AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
      count: 6,
      keyPrefix: "bay",
      relation: { type: "grid", columns: 2, stepX: 1, stepZ: 1 },
    });
    assert.equal(repA.keys.length, 4);
    assert.equal(repEdit.keys.length, 6);
    assert.deepEqual(
      AutoMovieGeometryEnvironment.expandPartSpaceRepeat({
        count: 4,
        keyPrefix: "bay",
        relation: { type: "grid", columns: 2, stepX: 1, stepZ: 1 },
      }),
      repA,
    );

    // 5. prepareLoadedDeck + ILoadedDeckReader.ground + ILoadedDeckReader.route (with & without obstacles).
    const deck = AutoMovieGeometryEnvironment.prepareLoadedDeck({
      entryId: "bridge",
      spaceId: "deck",
      width: 3,
      nodes: [{ x: 0, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }],
    });
    assert.equal(deck.success, true);
    assert.ok(deck.value !== null);
    const g0 = deck.value.ground({ spaceId: "deck", x: 3, z: 0 });
    assert.ok(g0 !== null && Math.abs(g0.height) <= 1e-12);
    assert.equal(deck.value.ground({ spaceId: "deck", x: 20, z: 0 }), null);

    const routeBody: IAutoMovieRoutePlan.IBody = {
      shapes: [{
        kind: "box",
        id: "walker",
        material: "wood",
        transform: environmentFrame({ x: 0, y: 0.5, z: 0 }),
        halfExtents: { x: 0.25, y: 0.5, z: 0.25 },
      }],
      contacts: [{ x: 0, z: 0 }],
      turning: { radius: 0, courses: [0] },
      slope: 0.5,
      step: 0.2,
      gap: 0.1,
    };
    const deckRoute = deck.value.route({
      body: routeBody,
      from: { position: { x: 1, y: 0, z: 0 }, heading: 0 },
      to: { position: { x: 5, y: 0, z: 0 }, heading: 0 },
      spacing: 0.5,
      most: 1000,
    });
    assert.equal(deckRoute.success, true);
    const blocker: IAutoMovieEnvironmentCollisionShape = {
      id: "wall",
      entryId: "wall",
      partId: "wall",
      anchored: true,
      material: null,
      frame: environmentFrame({ x: 3, y: 1, z: 0 }),
      bounds: { min: { x: 2.5, y: 0, z: -2 }, max: { x: 3.5, y: 2, z: 2 } },
      geometry: { kind: "box", halfExtents: { x: 0.5, y: 1, z: 2 } },
    };
    const blockedRoute = deck.value.route({
      body: routeBody,
      from: { position: { x: 1, y: 0, z: 0 }, heading: 0 },
      to: { position: { x: 5, y: 0, z: 0 }, heading: 0 },
      spacing: 0.5,
      most: 1000,
      obstacles: [blocker],
    });
    assert.equal(blockedRoute.success, false);
    assert.deepEqual(
      deck.value.route({
        body: routeBody,
        from: { position: { x: 1, y: 0, z: 0 }, heading: 0 },
        to: { position: { x: 5, y: 0, z: 0 }, heading: 0 },
        spacing: 0.5,
        most: 1000,
      }),
      deckRoute,
    );
  });

  test("planLinkRoute (with resolveSite, fluidDepth, onLinkOpened), prepareJoinedEnvironmentLinks (at, routeAt), joinEnvironmentLinks, and portFrame/controlValue callbacks", (): void => {
    // 1. planLinkRoute with holds (resolveSite), fluid (fluidDepth), and onLinkOpened observer.
    const f0 = environmentFrame({ x: 0, y: 0, z: 0 });
    const f1 = environmentFrame({ x: 1, y: 0, z: 0 });
    const f2 = environmentFrame({ x: 2, y: 0, z: 0 });
    const graph: IAutoMovieEnvironmentRouteGraph = {
      portals: [
        { id: "p0", spaceId: "s0", kind: "opening", frame: f0, width: 1.5, height: 2.5 },
        { id: "p1", spaceId: "s1", kind: "opening", frame: f1, width: 1.5, height: 2.5 },
        { id: "p2", spaceId: "s2", kind: "opening", frame: f2, width: 1.5, height: 2.5 },
      ],
      links: [
        {
          connectorId: "climb",
          from: "p0",
          to: "p1",
          length: 1,
          fixtureId: null,
          sections: [{
            kind: "level",
            width: 1.2,
            height: 2.2,
            spaceId: "s0",
            surfaceId: null,
            availableStart: null,
            support: "holds",
            sites: [{ thing: ["ladder"], site: "r0" }, { thing: ["ladder"], site: "r1" }],
            points: [f0.position, f1.position],
          }],
        },
        {
          connectorId: "wade",
          from: "p1",
          to: "p2",
          length: 1,
          fixtureId: null,
          sections: [{
            kind: "level",
            width: 1.2,
            height: 2.2,
            spaceId: "s1",
            surfaceId: null,
            availableStart: null,
            support: "fluid",
            points: [f1.position, f2.position],
          }],
        },
      ],
    };
    const multiBody: IAutoMovieRoutePlan.IBody = {
      shapes: [{
        kind: "box",
        id: "actor",
        material: "wood",
        transform: environmentFrame({ x: 0, y: 0.9, z: 0 }),
        halfExtents: { x: 0.3, y: 0.9, z: 0.3 },
      }],
      contacts: [{ x: 0, z: 0 }],
      turning: { radius: 0, courses: [0] },
      slope: 1,
      step: 0.3,
      gap: 0.2,
      manners: [
        { id: "climb", support: "holds", maxHoldReach: 1.2 },
        { id: "swim", support: "fluid", maxDepth: 2 },
      ],
    };
    let siteCalls: number = 0;
    let fluidCalls: number = 0;
    let openedCalls: number = 0;
    const planRes = AutoMovieGeometryEnvironment.planLinkRoute({
      graph,
      from: "p0",
      to: "p2",
      body: multiBody,
      resolveSite: (ref) => {
        ++siteCalls;
        return ref.site === "r0" ? { x: 0, y: 0.5, z: 0 } : { x: 1, y: 0.5, z: 0 };
      },
      fluidDepth: () => {
        ++fluidCalls;
        return 0.8;
      },
      onLinkOpened: () => {
        ++openedCalls;
      },
    });
    assert.equal(planRes.success, true);
    assert.ok(siteCalls >= 2 && fluidCalls >= 1 && openedCalls >= 2);
    assert.deepEqual(planRes.value?.pieces.map((p) => p.connectorId), ["climb", "wade"]);

    // Missing site refusal and edit/undo parity.
    const missingSite = AutoMovieGeometryEnvironment.planLinkRoute({
      graph,
      from: "p0",
      to: "p2",
      body: multiBody,
      resolveSite: () => null,
      fluidDepth: () => 0.8,
    });
    assert.equal(missingSite.success, false);
    assert.equal(missingSite.errors[0]!.kind, "missing-site");

    // 1b. Public prepareLinkRouteGraph reuse (1 new / 0 retained valid, stale handle safety, edit/undo parity)
    //     and interval-bounded fluidDepth ({ lower, upper }) admission, breach, and unresolved refusal.
    for (const n of [16, 32]) {
      let builds: number = 0;
      const nodes = Array.from({ length: 2 * n }, (_, i) => ({
        id: `n${i}`,
        spaceId: `s${i}`,
        kind: "opening" as const,
        frame: environmentFrame({ x: i, y: 0, z: 0 }),
        width: 1.5,
        height: 2.5,
      }));
      const edges = Array.from({ length: n }, (_, i) => ({
        connectorId: `e${i}`,
        from: `n${2 * i}`,
        to: `n${2 * i + 1}`,
        length: 1,
        fixtureId: null,
        sections: [{
          kind: "level" as const,
          width: 1.2,
          height: 2.2,
          spaceId: `s${2 * i}`,
          surfaceId: null,
          availableStart: null,
          points: [nodes[2 * i]!.frame.position, nodes[2 * i + 1]!.frame.position] as const,
        }],
      }));
      const countedGraph: IAutoMovieEnvironmentRouteGraph = {
        portals: nodes,
        get links() {
          ++builds;
          return edges;
        },
      };
      const preparedGraph = AutoMovieGeometryEnvironment.prepareLinkRouteGraph(countedGraph);
      assert.equal(builds, 0);
      for (let i: number = 0; i < n; ++i) {
        const res = AutoMovieGeometryEnvironment.planLinkRoute({
          graph: countedGraph,
          prepared: preparedGraph,
          from: `n${2 * i}`,
          to: `n${2 * i + 1}`,
          body: multiBody,
        });
        assert.equal(res.success, true);
      }
      assert.equal(builds, 1);

      // Edited graph with stale handle safely rebuilds from the new graph without returning stale routes.
      const editedGraph: IAutoMovieEnvironmentRouteGraph = {
        portals: nodes,
        links: edges.slice(1),
      };
      const editedRes = AutoMovieGeometryEnvironment.planLinkRoute({
        graph: editedGraph,
        prepared: preparedGraph,
        from: "n0",
        to: "n1",
        body: multiBody,
      });
      assert.equal(editedRes.success, false);
      assert.equal(editedRes.errors[0]!.kind, "disconnected");

      // Undo back to original graph with original prepared handle: 0 rebuilds and exact parity with fresh call.
      const undoRes = AutoMovieGeometryEnvironment.planLinkRoute({
        graph: countedGraph,
        prepared: preparedGraph,
        from: "n0",
        to: "n1",
        body: multiBody,
      });
      assert.equal(builds, 1);
      const unoptimizedControl = AutoMovieGeometryEnvironment.planLinkRoute({
        graph: countedGraph,
        from: "n0",
        to: "n1",
        body: multiBody,
      });
      assert.equal(builds, 2);
      assert.deepEqual(undoRes, unoptimizedControl);
    }

    // Interval-bounded fluidDepth ({ lower, upper }) controls: admitted, unresolved, and breached.
    const fordGraph: IAutoMovieEnvironmentRouteGraph = {
      portals: [graph.portals[1]!, graph.portals[2]!],
      links: [graph.links[1]!],
    };
    const waderBody: IAutoMovieRoutePlan.IBody = {
      ...multiBody,
      manners: [{ id: "wade", support: "fluid", maxDepth: 1.0 }],
    };
    const intervalOk = AutoMovieGeometryEnvironment.planLinkRoute({
      graph: fordGraph,
      from: "p1",
      to: "p2",
      body: waderBody,
      fluidDepth: () => ({ lower: 0.4, upper: 1.0 }),
    });
    assert.equal(intervalOk.success, true);

    const intervalUnresolved = AutoMovieGeometryEnvironment.planLinkRoute({
      graph: fordGraph,
      from: "p1",
      to: "p2",
      body: waderBody,
      fluidDepth: () => ({ lower: 0.8, upper: 1.2 }),
    });
    assert.equal(intervalUnresolved.success, false);
    assert.deepEqual(
      intervalUnresolved.errors.map((e) => [e.kind, e.measured, e.bound]),
      [["depth", null, 1.0]],
    );

    const intervalBreached = AutoMovieGeometryEnvironment.planLinkRoute({
      graph: fordGraph,
      from: "p1",
      to: "p2",
      body: waderBody,
      fluidDepth: () => ({ lower: 1.25, upper: 1.5 }),
    });
    assert.equal(intervalBreached.success, false);
    assert.deepEqual(
      intervalBreached.errors.map((e) => [e.kind, e.measured, e.bound]),
      [["depth", 1.25, 1.0]],
    );

    // 2. prepareJoinedEnvironmentLinks (at, routeAt), joinEnvironmentLinks, and portFrame/controlValue memoization.
    const spaces = [
      { occurrenceId: "left", graph: makeGraph("left", 0) },
      { occurrenceId: "right", graph: makeGraph("right", 2.2) },
      { occurrenceId: "island", graph: makeGraph("island", 50) },
    ];
    const links: readonly AutoMovieGeometryEnvironment.IJoinedLinkDeclaration[] = [
      {
        id: "bridge-ab",
        fromOccurrence: "left",
        fromPortal: "b",
        toOccurrence: "right",
        toPortal: "a",
        reach: 1,
        control: { name: "gate", min: 0.5, max: 1 },
      },
      {
        id: "island-hop",
        fromOccurrence: "island",
        fromPortal: "a",
        toOccurrence: "island",
        toPortal: "b",
        reach: 1,
      },
    ];
    const prepared = AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks({ spaces, links });
    let portFrameCalls: number = 0;
    let controlCalls: number = 0;
    const makeState = (gate: number): AutoMovieGeometryEnvironment.IJoinedLinkState => ({
      portFrame: (occ, port) => {
        ++portFrameCalls;
        if (occ === "left" && port === "b") return environmentFrame({ x: 2, y: 0, z: 0 });
        if (occ === "right" && port === "a") return environmentFrame({ x: 2.2, y: 0, z: 0 });
        return undefined;
      },
      controlValue: (name) => {
        ++controlCalls;
        return name === "gate" ? gate : undefined;
      },
    });
    const scopedOpen = prepared.routeAt({ from: "left/a", to: "right/b", state: makeState(1) });
    assert.equal(scopedOpen.reachable, true);
    // Scoped routeAt evaluates only bridge-ab (2 ports, 1 control), skipping disconnected island-hop!
    assert.equal(portFrameCalls, 2);
    assert.equal(controlCalls, 1);

    const closed = prepared.routeAt({ from: "left/a", to: "right/b", state: makeState(0) });
    assert.equal(closed.reachable, false);
    assert.equal(closed.refusals[0]!.kind, "control");

    const fullAt = prepared.at(makeState(1)).route("left/a", "right/b");
    const oneShot = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces,
      links,
      state: makeState(1),
    }).route("left/a", "right/b");
    assert.deepEqual(fullAt.connectors, scopedOpen.connectors);
    assert.deepEqual(oneShot.connectors, scopedOpen.connectors);
  });

  test("measureRoomFacesVolume, prepareRoomLocator (at, measure), roomOfPoint, orderRidingPlaces, poseRidingPlaces, resolveSpaceStations, reconcileTerrainBorders, evaluateWallRelease, prepareOccurrenceIndex, prepareWaterQuery, prepareEnvironmentAir, and prepareHollowedMatter", (): void => {
    // 1. Rooms: deferred volume in prepareRoomLocator + parity with roomOfPoint + edit/undo.
    let faceReads: number = 0;
    const rooms = [makeRoom("r0", 0, () => { ++faceReads; }), makeRoom("r1", 10, () => { ++faceReads; })];
    const vol = AutoMovieGeometryEnvironment.measureRoomFacesVolume(makeCubeFaces(2, 2, 2, 4));
    assert.equal(vol.enclosed, true);
    assert.ok(Math.abs(vol.volumeCubicMeters - 64) <= 1e-9);
    const locator = AutoMovieGeometryEnvironment.prepareRoomLocator(rooms);
    assert.equal(faceReads, 0);
    const hit = locator.at({ x: 2, y: 2, z: 2 });
    assert.deepEqual(hit, { spaceId: "r0", enclosed: true });
    assert.deepEqual(AutoMovieGeometryEnvironment.roomOfPoint(rooms, { x: 2, y: 2, z: 2 }), hit);
    const readsAfterHit: number = faceReads;
    const m0 = locator.measure("r0");
    const m1 = locator.measure("r0");
    assert.equal(m0, m1);
    assert.equal(faceReads, readsAfterHit);

    // 2. Riding places: topological order + single-pass pose composition + cycle reporting.
    const ridingNodes: readonly AutoMovieGeometryEnvironment.IRidingPlaceNode[] = [
      { id: "child", parent: "root", part: ["car"], port: null, restOffset: environmentFrame({ x: 1, y: 0, z: 0 }) },
      { id: "root", parent: null, part: null, port: null, restOffset: environmentFrame({ x: 2, y: 0, z: 0 }) },
    ];
    const ordered = AutoMovieGeometryEnvironment.orderRidingPlaces(ridingNodes);
    assert.deepEqual(ordered.order.map((n) => n.id), ["root", "child"]);
    let composedCount: number = 0;
    const posed = AutoMovieGeometryEnvironment.poseRidingPlaces(
      ordered.order,
      (node) => node.id === "child" ? { frame: environmentFrame({ x: 5, y: 0, z: 0 }), absolute: true } : environmentFrame(),
      () => { ++composedCount; },
    );
    assert.equal(composedCount, 2);
    assert.equal(posed.get("child")!.position.x, 6);

    // 3. Stations, terrain borders, wall release, occurrence index, water, air, hollowed matter.
    const stations = AutoMovieGeometryEnvironment.resolveSpaceStations({
      stations: [{ id: "desk", anchor: ["desk", "base"], focus: { x: 0, y: 0, z: 2 } }],
      anchors: new Map<string, IAutoMovieRigidTransform>([["desk/base", environmentFrame()]]),
    });
    assert.equal(stations.faults.length, 0);
    assert.equal(stations.stations.length, 1);

    const terrainBase: IAutoMovieEnvironmentTerrain = {
      type: "terrain",
      width: 10,
      depth: 10,
      tolerance: 0.25,
      relief: { type: "plane", height: 0 },
      finish: { color: "#668855" },
      borders: [{ edge: "maxX", neighbor: ["b"], neighborEdge: "minX", heightRule: "blend", blendWidth: 2 }],
    };
    const borders = AutoMovieGeometryEnvironment.reconcileTerrainBorders({
      parcels: [
        { id: "a", terrain: terrainBase, frame: environmentFrame({ x: 0, y: 0, z: 0 }), rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 } },
        { id: "b", terrain: { ...terrainBase, borders: [] }, frame: environmentFrame({ x: 10, y: 0, z: 0 }), rule: { kind: "plane", originHeight: 0.2, slopeX: 0, slopeZ: 0 } },
      ],
    });
    assert.equal(borders.faults.length, 0);
    assert.ok(borders.seams[0]!.remainingHeightDiff <= 1e-9);

    const wall = AutoMovieGeometryEnvironment.evaluateWallRelease({
      wallId: "w",
      wallFrame: environmentFrame(),
      wallOutline: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }],
      wallThickness: 0.2,
      openings: [],
      releases: [{ id: "p", outline: [{ x: 1, y: 0.5 }, { x: 3, y: 0.5 }, { x: 3, y: 2.5 }, { x: 1, y: 2.5 }] }],
    });
    assert.equal(wall.pieces.length, 1);
    assert.equal(wall.faults.length, 0);

    const occs: IAutoMovieCompiledEnvironment["placements"] = [{
      id: "o0",
      entryId: "o0",
      path: ["o0"],
      iterations: [],
      frame: environmentFrame(),
      model: null,
      bounds: { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 2, z: 1 } },
      anchored: true,
      anchoredParts: [],
    }];
    const occIndex = AutoMovieGeometryEnvironment.prepareOccurrenceIndex(occs);
    assert.equal(occIndex.queryVolume({ min: { x: -2, y: 0, z: -2 }, max: { x: 2, y: 2, z: 2 } }).length, 1);
    assert.equal(occIndex.queryVolume({ min: { x: 10, y: 0, z: 10 }, max: { x: 12, y: 2, z: 12 } }).length, 0);

    const medium: IAutoMovieMedium = { scattering: 0.1, absorption: 0.2, anisotropy: 0.4 };
    let wavePreps: number = 0;
    const pool: ICompiledWaterBody = {
      id: "pool",
      path: ["yard", "pool"],
      frame: environmentFrame(),
      levelAnchor: { x: 0, y: 1, z: 0 },
      restLevel: 1,
      bedDepth: 2,
      regionSpaceId: null,
      unbounded: false,
      medium,
      bounds: { min: { x: -2, y: -1, z: -2 }, max: { x: 2, y: 1, z: 2 } },
      waves: { type: "gerstner", level: 0, waves: [{ direction: { x: 1, y: 0, z: 0 }, length: 4, amplitude: 0.1, steepness: 0, phase: 0 }] },
    };
    const water = AutoMovieGeometryEnvironment.prepareWaterQuery({
      waters: [pool],
      prepareWaves: createWaveLaw(),
      onWavesPrepared: () => { ++wavePreps; },
    });
    assert.equal(wavePreps, 0);
    const w0 = water.surfaceAt(0, 0, 0);
    const w1 = water.surfaceAt(0, 0, 0);
    // The crest of the wave stands at the origin.
    assert.equal(w0?.level, 1.1);
    assert.deepEqual(w1, w0);
    assert.equal(wavePreps, 1);

    const reg = buildEnclosedRegion({
      spaceId: "cave",
      path: ["cave"],
      declarationIndex: 0,
      spec: {
        extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 6 }, height: 3 },
        air: { medium, covered: true },
      },
    }).record;
    const air = AutoMovieGeometryEnvironment.prepareEnvironmentAir({ regions: [reg] });
    assert.equal(air.mediumAt({ x: 3, y: 1.5, z: 3 }).spaceId, "cave");

    const hollowed = AutoMovieGeometryEnvironment.prepareHollowedMatter({
      hostId: "hill",
      hostBounds: { min: { x: -2, y: -2, z: -2 }, max: { x: 10, y: 6, z: 10 } },
      regions: [reg],
    });
    assert.equal(hollowed.faults.length, 0);
    assert.ok(hollowed.floorAt({ x: 3, y: 1, z: 3 }) !== null);
  });

  test("resolves authored coupling windows into numeric rows and rejects invalid or ambiguous windows", (): void => {
    const windowCoupling = {
      type: "sum" as const,
      terms: [
        { coordinate: { thing: ["door"], joint: "open" }, factor: 1 },
        {
          coordinate: { thing: ["car"], joint: "cab" },
          factor: -1,
          table: { halfWidth: 0.25, plateau: 0.5 },
        },
      ],
      range: { least: 0, most: 0 },
    };
    const resolved = AutoMovieGeometryEnvironment.resolveCoupling(windowCoupling);
    assert.equal(resolved.success, true);
    if (resolved.success && resolved.value.type === "sum") {
      assert.deepEqual(resolved.value.terms[1]!.table, {
        rows: [
          { at: -0.25, value: 0 },
          { at: -0.125, value: 1 },
          { at: 0.125, value: 1 },
          { at: 0.25, value: 0 },
        ],
      });
    }
    assert.deepEqual(
      AutoMovieGeometryEnvironment.resolveCoupling(windowCoupling),
      resolved,
    );

    const explicitRows = {
      type: "sum" as const,
      terms: [
        { coordinate: { thing: ["door"], joint: "open" }, factor: 1 },
        {
          coordinate: { thing: ["car"], joint: "cab" },
          factor: -1,
          table: { rows: [{ at: 0, value: 0 }, { at: 1, value: 1 }] },
        },
      ],
      range: { least: 0, most: 0 },
    };
    const passSum = AutoMovieGeometryEnvironment.resolveCoupling(explicitRows);
    assert.equal(passSum.success, true);
    if (passSum.success) assert.equal(passSum.value, explicitRows);

    const directTable = {
      type: "table" as const,
      leader: { thing: ["car"], joint: "cab" },
      follower: { thing: ["door"], joint: "open" },
      rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }],
    };
    const passTable = AutoMovieGeometryEnvironment.resolveCoupling(directTable);
    assert.equal(passTable.success, true);
    if (passTable.success) assert.equal(passTable.value, directTable);

    for (const badTable of [
      {},
      { rows: [{ at: 0, value: 0 }, { at: 1, value: 1 }], halfWidth: 0.25, plateau: 0.5 },
      { halfWidth: 0.25, plateau: 0.5, repeats: true },
      { halfWidth: 0, plateau: 0.5 },
      { halfWidth: -0.25, plateau: 0.5 },
      { halfWidth: Infinity, plateau: 0.5 },
      { halfWidth: 0.25, plateau: 0 },
      { halfWidth: 0.25, plateau: 1 },
      { halfWidth: 1, plateau: 1 - 1e-18 },
    ]) {
      const bad = AutoMovieGeometryEnvironment.resolveCoupling({
        ...windowCoupling,
        terms: [
          windowCoupling.terms[0]!,
          { ...windowCoupling.terms[1]!, table: badTable as never },
        ],
      });
      assert.equal(bad.success, false, JSON.stringify(badTable));
    }

    // Counted sum terms require positive safe integer factors even without a table,
    // while uncounted signed factors and positive safe integer counts pass.
    const validCounted = {
      type: "sum" as const,
      terms: [
        { coordinate: { thing: ["door"], joint: "open" }, factor: 36, count: true as const },
        { coordinate: { thing: ["car"], joint: "cab" }, factor: 12, count: true as const },
      ],
      range: { least: 0, most: 0 },
    };
    const okCount = AutoMovieGeometryEnvironment.resolveCoupling(validCounted);
    assert.equal(okCount.success, true);
    if (okCount.success) assert.equal(okCount.value, validCounted);

    for (const badFactor of [-12, 0, 1.5, Infinity]) {
      const badCount = AutoMovieGeometryEnvironment.resolveCoupling({
        ...validCounted,
        terms: [
          validCounted.terms[0]!,
          { coordinate: { thing: ["car"], joint: "cab" }, factor: badFactor, count: true },
        ],
      });
      assert.equal(badCount.success, false, String(badFactor));
      assert.ok(
        badCount.errors.some((e) => e.path === "$input.terms[1].factor"),
        JSON.stringify(badCount.errors),
      );
    }
  });
});
