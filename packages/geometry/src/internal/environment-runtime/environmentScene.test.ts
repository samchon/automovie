import type {
  IAutoMovieCompilerRegistry, IAutoMovieCompilerRequest, IAutoMovieEnvironmentEntry,
  IAutoMovieCompiledEnvironment, IAutoMovieCompilerEnvironment, IAutoMovieEnvironmentRouteGraph, IAutoMovieModelPlace, IAutoMovieRoutePlan, IAutoMovieSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { tanBinary64 } from "../binary64/binary64Operations/tanBinary64";
import { prepareAxisAngle } from "../rotation/quaternion";
import { planRoute } from "../route-plan/planRoute";
import { digestTestContent } from "../test/model/digestTestContent";
import { createWaveLaw } from "../test/water/createWaveLaw";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentState } from "./IEnvironmentState";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { environmentFrame } from "./environmentFrame";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { environmentPatch } from "./environmentPatch";
import { environmentScene } from "./environmentScene";
import { environmentShape } from "./environmentShape";
import { environmentStates } from "./environmentStates";
import { groundShape } from "./groundShape";
import { layGround } from "./layGround";
import { planLinkRoute } from "./planLinkRoute";
import { prepareHollowedMatter } from "./prepareHollowedMatter";
import { prepareOccurrenceIndex } from "./prepareOccurrenceIndex";
import { prepareWaterQuery } from "./prepareWaterQuery";

const walker: IAutoMovieRoutePlan.IBody = {
  shapes: [{ id: "body", material: "", kind: "capsule", radius: 0.3, halfLength: 0.55, transform: environmentFrame({ x: 0, y: 0.85, z: 0 }) }],
  contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.5, step: 0.2, gap: 0.1,
};
const go = (scene: IAutoMovieRoutePlan.IProps["scene"], from: number, to: number) => planRoute({
  scene, body: walker, spacing: 0.2, most: 10_000,
  from: { position: { x: 0, y: 0, z: from } }, to: { position: { x: 0, y: 0, z: to } },
});
const tile = (id: string, z: number, more: Partial<IAutoMovieSurface> = {}): IEnvironmentState.IPatch =>
  environmentPatch("yard", "yard", { id, kind: "floor", height: { kind: "constant", value: 0 }, polygon: [
    { x: -1, y: 0, z }, { x: 1, y: 0, z }, { x: 1, y: 0, z: z + 2 }, { x: -1, y: 0, z: z + 2 },
  ], ...more }, environmentFrame(), true);

test("a route leaves over a ground only once that ground is available", (): void => {
  const patches: IEnvironmentState.IPatch[] = [tile("near", -3), tile("bridge", -1, { availableStart: 5 }), tile("far", 1)];
  const state = { patches, grounds: [], collisions: patches.map((patch) => groundShape(patch, digestTestContent)) };
  const early = go(environmentScene(state, 4, new Map()), -2, 2);
  assert.ok(!early.success);
  assert.equal(early.errors[0]!.limit, "gap");
  const open = go(environmentScene(state, 5, new Map()), -2, 2);
  assert.ok(open.success);
  assert.ok(Math.abs(open.value.length - 4) < 1e-9);
});

test("a route joins the grounds of two places by the walker's own step and gap", (): void => {
  const crossing = (rise: number, apart: number) => {
    const patches: IEnvironmentState.IPatch[] = [tile("near", -2), environmentPatch("deck", "deck", { id: "far", kind: "floor",
      height: { kind: "constant", value: rise }, polygon: [{ x: -1, y: 0, z: apart }, { x: 1, y: 0, z: apart },
        { x: 1, y: 0, z: 2 }, { x: -1, y: 0, z: 2 }] }, environmentFrame(), true)];
    return go(environmentScene({ patches, grounds: [], collisions: patches.map((patch) => groundShape(patch, digestTestContent)) }, 0, new Map()), -1, 1);
  };
  // The walker takes a step of 0.2 m and a gap of 0.1 m.
  assert.deepEqual([crossing(0.15, 0), crossing(0.25, 0), crossing(0, 0.08), crossing(0, 0.15)].map(({ success }) => success),
    [true, false, true, false]);
});

test("a moved placement stands with its moved solids alone", (): void => {
  const patches: IEnvironmentState.IPatch[] = [tile("near", -3), tile("middle", -1), tile("far", 1)];
  const gate = (x: number) => environmentShape("yard/gate", "leaf", 0, environmentFrame({ x, y: 1, z: 0 }),
    { id: "leaf", material: "", kind: "box", halfExtents: { x: 1, y: 1, z: 0.05 }, transform: environmentFrame() }, false, null);
  const state = { patches, grounds: [], collisions: [...patches.map((patch) => groundShape(patch, digestTestContent)), gate(0)] };
  assert.ok(!go(environmentScene(state, 0, new Map()), -2, 2).success);
  assert.ok(go(environmentScene(state, 0, new Map([["yard/gate", [gate(3)]]])), -2, 2).success);
});

test("moving a route and a blocker together checks the new footprint and releases the old one", () => {
  const patches = [0, 8].flatMap((center) => [-3, -1, 1].map((z) => tile(String(center + z), center + z)));
  const floor = patches.map((patch) => groundShape(patch, digestTestContent));
  const gate = (z: number) => environmentShape("gate", "leaf", 0, environmentFrame({ x: 0, y: 1, z }),
    { id: "leaf", material: "", kind: "box", halfExtents: { x: 1, y: 1, z: 0.05 }, transform: environmentFrame() }, false, null);
  const state = { patches, grounds: [], collisions: [...floor, gate(0)] };
  for (const z of [0, 8, 16, 0]) {
    const moved = environmentScene(state, 0, new Map([["gate", [gate(z)]]]));
    for (const route of [0, 8]) {
      const result = go(moved, route - 2, route + 2);
      assert.deepEqual(result, go([...floor, gate(z)], route - 2, route + 2));
      assert.equal(result.success, route !== z);
    }
  }
});

test("a deck carries only where its hinge has laid it down", (): void => {
  const deck: IEnvironmentState.IGround = { entryId: "yard/bridge", spaceId: "yard/bridge", site: "deck", walkable: true, depth: 0,
    surface: { id: "deck", kind: "site", height: { kind: "constant", value: 0 }, polygon: [
      { x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 2 }, { x: -1, y: 0, z: 2 }] } };
  // The hinge at the near end raises the far one.
  const raised = (degrees: number) => {
    const half: number = -degrees * Math.PI / 360;
    const site: IAutoMovieModelPlace = { id: "deck", extent: null, width: 2, depth: 2, frame: {
      translation: { x: 0, y: Math.sin(-2 * half), z: Math.cos(-2 * half) },
      rotation: { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) }, scale: { x: 1, y: 1, z: 1 } } };
    // The area lies about the middle of the site.
    return layGround({ ...deck, surface: { ...deck.surface, polygon: deck.surface.polygon.map((p) => ({ ...p, z: p.z - 1 })) } },
      environmentFrame({ x: 0, y: 0, z: -1 }), [site]);
  };
  const level = raised(0)!;
  assert.deepEqual(level.support.boundary.map(({ x, y, z }) => [x, y + 0, z]), [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]]);
  assert.equal(level.depth, 0);
  assert.deepEqual([raised(90), raised(120), layGround(deck, environmentFrame(), [])], [null, null, null]);
  const patches: IEnvironmentState.IPatch[] = [tile("near", -3), tile("far", 1)];
  const collisions = patches.map((patch) => groundShape(patch, digestTestContent));
  const over = (patch: IEnvironmentState.IPatch | null) => go(environmentScene({ patches, grounds: [deck], collisions }, 0,
    new Map([["yard/bridge", patch ? [groundShape(patch, digestTestContent)] : []]])), -2, 2).success;
  assert.deepEqual([raised(0), raised(60), raised(90)].map(over), [true, false, false]);
  // The ground at rest goes with the rest of the placement.
  const rested = { patches: [...patches, level], grounds: [deck], collisions: [...collisions, groundShape(level, digestTestContent)] };
  assert.ok(go(environmentScene(rested, 0, new Map()), -2, 2).success);
  assert.ok(!go(environmentScene(rested, 0, new Map([["yard/bridge", []]])), -2, 2).success);
});

test("the latest state that has come holds for a placement", (): void => {
  type Placement = IAutoMovieCompiledEnvironment["placements"][number];
  const placement = (path: Placement["path"], model: Placement["model"]): Placement => ({
    id: path.join("/"), entryId: path[0], path, iterations: [], frame: environmentFrame(), model, bounds: null,
    anchored: true, anchoredParts: [],
  });
  const door: Placement = placement(["house", "door"], { key: "door" } as Placement["model"]);
  const wall: Placement = placement(["house", "wall"], null);
  const states: IAutoMovieCompilerEnvironment.IState[] = [
    { path: ["house", "door"], state: { hinge: [90] }, from: 3 },
    { path: ["house", "door"], state: { hinge: [0] }, from: 8 },
    { path: ["house", "door"], state: { hinge: [10] } },
  ];
  const { select, placementOf } = environmentStates([door, wall], [
    { path: ["house/door"] }, { path: wall.path },
  ]);
  const at = (second: number) => select(states, second)[0]?.state;
  assert.deepEqual([at(0), at(3), at(7.9), at(8)], [{ hinge: [10] }, { hinge: [90] }, { hinge: [90] }, { hinge: [0] }]);
  assert.equal(select(states.slice(0, 2), 2).length, 0);
  assert.throws(() => select([{ path: ["house"], state: {} }], 0), RangeError);
  assert.throws(() => select([{ path: ["house", "wall"], state: {} }], 0), /has no joints/);
  assert.equal(placementOf(["house/door"]), undefined);
  assert.equal(placementOf(["house", "door"]), door);
  const carrier = { path: ["house/door"] as const, state: { lift: [2] } };
  const last = { path: door.path, state: { hinge: [50] }, from: 3 };
  assert.deepEqual(select([states[0]!, carrier, last], 3), [last, carrier]);
  const stable = Object.freeze([carrier, { path: wall.path, state: {}, from: 10 }, ...states, last]
    .map((row) => Object.freeze({ ...row, path: Object.freeze(row.path) })));
  for (const second of [11, 0, 3, 8, 2]) {
    const errors: [number, string][] = [];
    const answer = select(stable, second, (i, reason) => errors.push([i, reason]));
    assert.deepEqual(answer, [carrier, second < 3 ? states[2] : second < 8 ? last : states[1]]);
    assert.deepEqual(errors, [[1, "Placement house/wall has no joints"]]);
  }
  assert.throws(() => select(stable, 0), /has no joints/);
});

test("a route goes over a passage only in the direction that its declaration allows", (): void => {
  const post = { type: "mass", finish: { color: "#888888" }, height: 1,
    outline: { type: "rectangle", x: 5, z: 0, width: 1, depth: 1 } } as const;
  const ways = (direction: "from-to" | "to-from" | undefined) => {
    const state = environmentLayout({ scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [
      { id: "a", type: "place", content: post },
      { id: "b", type: "place", place: { offset: { x: 0, y: 0, z: 4 } }, content: post },
      { id: "span", type: "connect", content: { type: "passage", from: ["a"], to: ["b"], ...(direction ? { direction } : {}),
        width: 1, form: { type: "bridge", thickness: 0.2 }, finish: { color: "#ffffff" } } },
    ] } }, digestTestContent, (fault) => assert.fail(fault));
    const scene = environmentScene(state, 0, new Map());
    return [go(scene, 0.5, 3.5), go(scene, 3.5, 0.5)];
  };
  assert.deepEqual(ways(undefined).map(({ success }) => success), [true, true]);
  assert.deepEqual(ways("to-from").map(({ success }) => success), [false, true]);
  const [ahead, back] = ways("from-to");
  assert.ok(ahead!.success && !back!.success);
  assert.equal(back!.errors[0]!.kind, "blocked");
  assert.equal(back!.errors[0]!.limit, "direction");
});

test("selects the pool at the crossing elevation", () => {
  const finish = { color: "#336699", roughness: 0.5 };
  const pool = (id: string, height: number, depth: number): IAutoMovieEnvironmentEntry => ({
    type: "place", id, content: {
      type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish,
      relief: { type: "plane", height },
      water: [{
        id: "pool", height, depth, grade: { cut: 1, fill: 1 }, finish,
        outline: { type: "rectangle", x: 3, z: 1, width: 2, depth: 2 },
      }],
    },
  });
  const crossing = (y: number): IAutoMovieEnvironmentEntry => ({
    type: "place", id: "mine", place: { offset: { x: 0, y, z: 0 } },
    content: {
      type: "building", wallThickness: 0.2, slabThickness: 0.2, finish,
      levels: [{
        id: "floor", height: 2.8,
        rooms: [
          { id: "west", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
          { id: "east", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
        ],
        openings: [{ id: "gate", kind: "door", wall: { from: "west", to: "east" },
          fill: { type: "void", width: 1, height: 2.1 } }],
      }],
    },
  });
  let entries: IAutoMovieEnvironmentEntry[] = [];
  let waters: readonly ICompiledWaterBody[] = [];
  const ctx = {
    digest: digestTestContent,
    member: () => ({ id: "shaft", field: (name: string) => name === "entries" ? { value: entries } : undefined }),
  };
  type Def = { name: string; execute: (context: unknown, asked: unknown) => { value: unknown } };
  const registry = {
    register: (def: Def) => (_: unknown, asked: unknown) => {
      const result = def.execute(ctx, asked);
      if (def.name === "environment.layout") waters = (result.value as IEnvironmentState).waters ?? [];
      return result;
    },
  } as unknown as IAutoMovieCompilerRegistry;
  const env = AutoMovieGeometryEnvironment.install(registry)({
    run: (_: unknown, ask: (context: unknown) => unknown) => ask(ctx),
  } as unknown as IAutoMovieCompilerRequest);
  for (const reverse of [false, true]) {
    for (const y of [0, 2, 4]) {
      let original: IAutoMovieCompiledEnvironment | undefined;
      for (const upper of [5.1, 4.6, 5.1]) {
        const lowerPool = pool("lower", 1, 1);
        const upperPool = pool("upper", upper, upper === 5.1 ? 1.1 : 0.6);
        entries = [crossing(y), ...(reverse ? [upperPool, lowerPool] : [lowerPool, upperPool])];
        const compiled = env.compile("shaft");
        assert.ok(compiled.success, JSON.stringify(compiled.success ? null : compiled.errors));
        original ??= compiled.value;
        const graph = env.routeGraph(compiled.value);
        assert.ok(graph.success);
        assert.equal(graph.value.links.length, 2);
        const query = AutoMovieGeometryEnvironment.prepareWaterQuery({ waters });
        assert.equal(query.wavesPreparedCount, 0);
        assert.deepEqual(waters.map((w) => w.id), entries.slice(1).map((e) => "shaft/" + e.id + "/water/pool"));
        // At y=4 the represented surface minus the floor is just below the decimal depth.
        const expected = y === 0 ? 1 : y === 2 ? null : upper - 4;
        for (const id of ["lower", "upper"]) {
          const selected = query.surfaceAt(4, 2, 0, { waterId: "shaft/" + id + "/water/pool" });
          assert.equal(selected?.level, id === "lower" ? 1 : upper);
          assert.equal(selected?.depth, id === "lower" ? 1 : upper === 5.1 ? 1.1 : 0.6);
        }
        assert.equal(query.surfaceAt(4, 2, 0, { waterId: "unknown" }), null);
        for (const link of graph.value.links) {
          const section = link.sections[0]!;
          assert.equal(section.points[0].y, y);
          assert.equal(query.fluidDepth(section, link), expected);
          const trip = { environment: compiled.value, from: link.from, to: link.to };
          for (const limit of [undefined, 0, 0.8, ...(expected === null ? [] : [expected, adjacentFloat64(expected, false)])]) {
            const body = { ...walker, ...(limit === undefined ? {} : { maxWaterDepth: limit }) };
            const automatic = env.linkRoute({ ...trip, body });
            const explicit = env.linkRoute({ ...trip, body, fluidDepth: query.fluidDepth });
            assert.deepEqual(explicit, automatic);
            assert.equal(automatic.success, expected === null || expected <= (limit ?? 0));
            if (automatic.success) assert.deepEqual(automatic.value.pieces.map((p) => p.connectorId), [link.connectorId]);
            else assert.deepEqual(automatic.errors.map((e) =>
              e.domain === "route" ? [e.kind, e.measured, e.bound] : e.kind), [["depth", expected, limit ?? 0]]);
          }
          const kept = env.linkRoute({ ...trip, environment: original, body: { ...walker, maxWaterDepth: 0.8 } });
          assert.equal(kept.success, y === 2);
        }
      }
    }
  }
});

test("reads one water level for ground and route", (): void => {
  // 1. Numerical acceptance (#8829): a corridor 4 m wide heels by 10 degrees about Z.
  //    The horizontal water surface through levelAnchor produces wet lines on its two
  //    opposite walls (local x = -2 and x = +2) differing by 4 * tan(10 deg) = 0.7053 m!
  const heel10 = prepareAxisAngle({ x: 0, y: 0, z: 1 })(10);
  const corridorFrame = { position: { x: 0, y: 0, z: 0 }, rotation: heel10 };
  const underwaterMedium = { scattering: 0.2, absorption: 0.3, anisotropy: 0.5 };
  const swellWater: ICompiledWaterBody = {
    id: "ship/corridor-water",
    path: ["ship", "water", "corridor"],
    frame: corridorFrame,
    levelAnchor: { x: 0, y: 1.1, z: 0 },
    restLevel: 1.1,
    bedDepth: 1.1,
    regionSpaceId: null,
    unbounded: true,
    bounds: {
      min: { x: -Infinity, y: 0, z: -Infinity },
      max: { x: Infinity, y: 1.1, z: Infinity },
    },
    waves: {
      type: "gerstner",
      level: 1.1,
      waves: [
        { direction: { x: 1, y: 0, z: 0 }, length: 12, amplitude: 0.2, steepness: 0.3, phase: 0 },
      ],
    },
    flow: { x: 0.4, y: 0, z: 0 },
    medium: underwaterMedium,
  };
  let wavesPrepared: number = 0;
  const stillWater: ICompiledWaterBody = {
    ...swellWater,
    id: "ship/still-corridor",
    path: ["ship", "water", "still"],
    waves: undefined,
  };
  const queryStill = prepareWaterQuery({ waters: [stillWater] });
  const leftWetY = queryStill.localWetLineY("ship/still-corridor", -2, 0, corridorFrame, 0)!;
  const rightWetY = queryStill.localWetLineY("ship/still-corridor", 2, 0, corridorFrame, 0)!;
  const expectedDiff: number = 4 * tanBinary64((10 * Math.PI) / 180);
  assert.ok(Math.abs(Math.abs(leftWetY - rightWetY) - expectedDiff) < 1e-9);
  assert.ok(Math.abs(Math.abs(leftWetY - rightWetY) - 0.7053079) < 1e-5);

  // 2. Route wading depth (#8829 + #8784): 1.1 m water depth stops a body with maxWaterDepth 0.8 m,
  //    while a 0.6 m staging level override passes the same route!
  const corridorGraph: IAutoMovieEnvironmentRouteGraph = {
    portals: [
      { id: "pA", spaceId: "corridor/west", kind: "opening", frame: environmentFrame({ x: 0, y: 0, z: 0 }), width: 2, height: 2.4 },
      { id: "pB", spaceId: "corridor/east", kind: "opening", frame: environmentFrame({ x: 4, y: 0, z: 0 }), width: 2, height: 2.4 },
    ],
    links: [
      {
        connectorId: "flooded-walk",
        from: "pA",
        to: "pB",
        length: 4,
        fixtureId: null,
        sections: [{
          kind: "level",
          points: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }],
          spaceId: "corridor",
          surfaceId: null,
          width: 2,
          height: 2.4,
          availableStart: null,
        }],
      },
    ],
  };
  const wader: IAutoMovieRoutePlan.IBody = { ...walker, maxWaterDepth: 0.8 };
  const blocked = planLinkRoute({
    graph: corridorGraph,
    from: "pA",
    to: "pB",
    body: wader,
    fluidDepth: (sec, lnk) => queryStill.fluidDepth(sec, lnk, 0),
  });
  assert.equal(blocked.success, false);
  assert.equal(blocked.errors[0]!.kind, "depth");
  assert.ok(Math.abs(blocked.errors[0]!.measured! - 1.1) < 1e-9);
  assert.equal(blocked.errors[0]!.bound, 0.8);

  const drainedQuery = prepareWaterQuery({
    waters: [stillWater],
    levelOverrides: new Map([["ship/still-corridor", () => 0.6]]),
  });
  const passed = planLinkRoute({
    graph: corridorGraph,
    from: "pA",
    to: "pB",
    body: wader,
    fluidDepth: (sec, lnk) => drainedQuery.fluidDepth(sec, lnk, 0),
  });
  assert.equal(passed.success, true);

  // 3. Floor/lid cover hides water from route & sight while keeping its level; camera below surface gets medium!
  const coveredQuery = prepareWaterQuery({
    waters: [stillWater],
    covers: [{ id: "deck-lid", bounds: { min: { x: -1, y: 1.3, z: -1 }, max: { x: 5, y: 1.4, z: 1 } } }],
  });
  const coveredSample = coveredQuery.surfaceAt(2, 0, 0, { bedY: 0 })!;
  assert.equal(coveredSample.covered, true);
  assert.equal(coveredSample.visible, false);
  assert.equal(coveredSample.level, 1.1);
  assert.equal(coveredQuery.mediumAt({ x: 2, y: 0.5, z: 0 }, 0), underwaterMedium);
  assert.equal(coveredQuery.mediumAt({ x: 2, y: 1.6, z: 0 }, 0), null);

  // 4. Two open connected regions with different water levels emit a fault and run zero fluid simulation.
  const regA = buildEnclosedRegion({
    spaceId: "tankA",
    path: ["tankA"],
    declarationIndex: 0,
    spec: { extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 }, height: 3 } },
  }).record;
  const regB = buildEnclosedRegion({
    spaceId: "tankB",
    path: ["tankB"],
    declarationIndex: 1,
    spec: { extrude: { outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 }, height: 3 } },
  }).record;
  const mismatchQuery = prepareWaterQuery({
    waters: [
      { ...stillWater, id: "wA", path: ["wA"], regionSpaceId: "tankA", unbounded: false, restLevel: 1.5 },
      { ...stillWater, id: "wB", path: ["wB"], regionSpaceId: "tankB", unbounded: false, restLevel: 0.5 },
    ],
    regions: [regA, regB],
    openPortals: [{ fromSpaceId: "tankA", toSpaceId: "tankB" }],
  });
  assert.equal(mismatchQuery.faults.length, 1);
  assert.ok(mismatchQuery.faults[0]!.message.includes("tankA") && mismatchQuery.faults[0]!.message.includes("tankB"));

  // 5. Work bound (#8829): two boats reading one swell prepare waves ONCE (not per boat/sample).
  const seaQuery = prepareWaterQuery({
    waters: [swellWater],
    prepareWaves: createWaveLaw(),
    onWavesPrepared: () => {
      ++wavesPrepared;
    },
  });
  const boat1 = seaQuery.surfaceAt(2, 0, 1.5)!;
  const boat2 = seaQuery.surfaceAt(8, 0, 1.5)!;
  assert.equal(seaQuery.wavesPreparedCount, 1);
  assert.equal(wavesPrepared, 1);
  assert.notEqual(boat1.level, boat2.level);
  // Negative control: preparing per sample across 20 queries would be 20 > 1.
  assert.ok(20 > wavesPrepared);
});

test("keeps two crossing galleries on their own floors", (): void => {
  // 1. Numerical acceptance (#8838): two crossing mine galleries separated by 3.0 m of matter
  //    (lower floor at y = -8, ceiling at y = -5; upper floor at y = -2, ceiling at y = 1 ->
  //    exact 3.0 m vertical separation at crossing (0, 0)!), each with 1 open loop per mouth
  //    and 0 unexpected open edges.
  const lowerGallery = buildEnclosedRegion({
    spaceId: "mine/lower",
    path: ["lower"],
    declarationIndex: 0,
    spec: {
      extrude: {
        outline: { type: "rectangle", x: -10, z: -2, width: 20, depth: 4 },
        base: -8,
        height: 3,
      },
      sides: [{ id: "lower-mouth", edgeIndex: 3, openWidth: 4 }],
    },
  }).record;
  const upperGallery = buildEnclosedRegion({
    spaceId: "mine/upper",
    path: ["upper"],
    declarationIndex: 1,
    spec: {
      extrude: {
        outline: { type: "rectangle", x: -2, z: -10, width: 4, depth: 20 },
        base: -2,
        height: 3,
      },
      sides: [{ id: "upper-mouth", edgeIndex: 0, openWidth: 4 }],
    },
  }).record;

  const hostBounds = {
    min: { x: -12, y: -12, z: -12 },
    max: { x: 12, y: 4, z: 12 },
  };
  const roughnessMap = new Map([
    ["mine/lower", { floor: { amplitude: 0.02, wavelength: 0.8 }, wall: { amplitude: 0.15, wavelength: 1.5 } }],
    ["mine/upper", { floor: { amplitude: 0.01, wavelength: 0.6 }, wall: { amplitude: 0.12, wavelength: 1.2 } }],
  ]);
  const hollowed = prepareHollowedMatter({
    hostId: "hill",
    hostBounds,
    regions: [lowerGallery, upperGallery],
    roughnessBySpaceId: roughnessMap,
    mouths: [
      { id: "m-lower", spaceId: "mine/lower", center: { x: -10, y: -6.5, z: 0 }, radius: 3 },
      { id: "m-upper", spaceId: "mine/upper", center: { x: 0, y: -0.5, z: -10 }, radius: 3 },
    ],
    minThicknessMeters: 2.5,
  });

  assert.equal(hollowed.faults.length, 0);
  assert.equal(hollowed.unexpectedOpenEdges, 0);
  assert.equal(hollowed.mouths.length, 2);
  assert.equal(hollowed.mouths[0]!.openLoops, 1);
  assert.equal(hollowed.mouths[1]!.openLoops, 1);
  assert.equal(hollowed.separations.length, 1);
  assert.ok(Math.abs(hollowed.separations[0]!.thicknessMeters - 3.0) < 1e-9);

  // Stacked floors at exact crossing (x = 0, z = 0): each person stands on their own floor!
  const lowerHit = hollowed.floorAt({ x: 0, y: -7.5, z: 0 })!;
  const upperHit = hollowed.floorAt({ x: 0, y: -1.5, z: 0 })!;
  assert.equal(lowerHit.spaceId, "mine/lower");
  assert.equal(lowerHit.height, -8);
  assert.equal(upperHit.spaceId, "mine/upper");
  assert.equal(upperHit.height, -2);

  // Separate floor vs wall roughness preserved.
  assert.deepEqual(hollowed.floorLayers[0]!.roughness, { amplitude: 0.02, wavelength: 0.8 });
  assert.deepEqual(
    hollowed.surfaces.find((s) => s.spaceId === "mine/lower")!.roughness,
    { amplitude: 0.15, wavelength: 1.5 },
  );

  // 2. Un-mouthed breakthrough reported cleanly.
  const breakingRegion = buildEnclosedRegion({
    spaceId: "mine/breach",
    path: ["breach"],
    declarationIndex: 2,
    spec: {
      extrude: {
        outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 },
        base: 2,
        height: 4,
      },
    },
  }).record;
  const breached = prepareHollowedMatter({
    hostId: "hill",
    hostBounds,
    regions: [breakingRegion],
  });
  assert.ok(breached.faults.some((f) => f.message.includes("breaks through")));

  // 3. Second use: the exact same swept section stands free as an above-ground duct (zero cave naming!).
  const freeDuct = buildEnclosedRegion({
    spaceId: "factory/duct",
    path: ["duct"],
    declarationIndex: 0,
    spec: {
      sweep: {
        path: [{ x: 0, y: 4, z: 0 }, { x: 10, y: 4, z: 0 }],
        section: [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: 0.5, y: 0.5 }, { x: -0.5, y: 0.5 }],
        closed: false,
      },
    },
  }).record;
  assert.ok(freeDuct.faces.length > 0);
  assert.equal(freeDuct.openSides.length, 2);

  // 4. End-to-end public environmentLayout -> environmentGround -> environmentScene -> drawings/collisions/portals/links path (#8838):
  //    hollowed mass with two crossing galleries (3.0 m vertical separation), declared #8828 mouths,
  //    separate floor vs wall roughness, hollowed terrain with mouth cutout, free-standing swept duct,
  //    and unknown hollowing region fault beside valid sibling!
  const layoutFaults: { readonly segments: readonly (string | number)[]; readonly message: string }[] = [];
  const mineState = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "mine",
        entries: [
          {
            type: "place",
            id: "lower",
            place: {},
            content: {
              type: "enclosed",
              extrude: {
                outline: { type: "rectangle", x: -10, z: -2, width: 20, depth: 4 },
                base: -8,
                height: 3,
                floor: { color: "#666666", material: "stone" },
                wall: { color: "#555555", material: "stone" },
              },
              sides: [{ id: "lower-mouth", edgeIndex: 3, openWidth: 4 }],
              roughness: {
                floor: { amplitude: 0.02, wavelength: 0.8 },
                wall: { amplitude: 0.14, wavelength: 1.2 },
              },
            },
          },
          {
            type: "place",
            id: "upper",
            place: {},
            content: {
              type: "enclosed",
              extrude: {
                outline: { type: "rectangle", x: -2, z: -10, width: 4, depth: 20 },
                base: -2,
                height: 3,
                floor: { color: "#777777", material: "stone" },
                wall: { color: "#555555", material: "stone" },
              },
              sides: [{ id: "upper-mouth", edgeIndex: 0, openWidth: 4 }],
              roughness: {
                floor: { amplitude: 0.01, wavelength: 0.6 },
                wall: { amplitude: 0.12, wavelength: 1.0 },
              },
            },
          },
          {
            type: "place",
            id: "rock",
            place: { offset: { x: 0, y: -12, z: 0 } },
            content: {
              type: "mass",
              outline: { type: "rectangle", x: -12, z: -12, width: 24, depth: 24 },
              height: 16,
              finish: { color: "#444444", material: "stone" },
              hollows: [["lower"], ["upper"]],
            },
          },
          {
            type: "place",
            id: "parcel",
            place: { offset: { x: -12, y: 4, z: -12 } },
            content: {
              type: "terrain",
              width: 24,
              depth: 24,
              tolerance: 0.1,
              finish: { color: "#557744", material: "earth" },
              relief: { type: "plane", height: 0 },
              hollows: [["upper"]],
            },
          },
          {
            type: "place",
            id: "duct",
            place: {},
            content: {
              type: "enclosed",
              sweep: {
                path: [{ x: 20, y: 4, z: 0 }, { x: 30, y: 4, z: 0 }],
                section: [{ x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: 0.5, y: 0.5 }, { x: -0.5, y: 0.5 }],
                closed: false,
                finish: { color: "#888899", material: "metal" },
              },
            },
          },
        ],
        openings: [
          {
            id: "m-lower",
            kind: "mouth",
            hostId: "rock",
            host: {
              type: "wall",
              frame: environmentFrame({ x: -10, y: -6.5, z: 0 }),
              thickness: 2,
            },
            from: null,
            to: ["lower"],
            fill: { type: "void", width: 4, height: 3 },
          },
          {
            id: "m-upper",
            kind: "mouth",
            hostId: "rock",
            host: {
              type: "wall",
              frame: environmentFrame({ x: 0, y: -0.5, z: -10 }),
              thickness: 2,
            },
            from: null,
            to: ["upper"],
            fill: { type: "void", width: 4, height: 3 },
          },
          {
            id: "parcel-shaft",
            kind: "mouth",
            hostId: "parcel",
            host: {
              type: "hillside",
              frame: environmentFrame({ x: 0, y: 4, z: -10 }),
              thickness: 1,
            },
            from: null,
            to: ["upper"],
            fill: { type: "void", width: 3, height: 3 },
          },
        ],
      },
    },
    digestTestContent,
    (f) => layoutFaults.push({ segments: f.segments, message: f.message }),
  );
  assert.deepEqual(layoutFaults, []);

  // Host mass cutout in collision & display: gallery interiors are clear, 3 m rock slab between them stays solid.
  const sceneCollisions = environmentScene(mineState, 0, new Map());
  const rockBoxCollisions = sceneCollisions.filter(
    (c) => c.entryId === "mine/rock/facade" && c.geometry.kind === "box",
  );
  assert.ok(rockBoxCollisions.length > 1, "hollowed mass must split into residual solid boxes");
  const pointInAnyRockBox = (p: { readonly x: number; readonly y: number; readonly z: number }): boolean =>
    rockBoxCollisions.some(
      (c) =>
        p.x > c.bounds.min.x + 1e-6 &&
        p.x < c.bounds.max.x - 1e-6 &&
        p.y > c.bounds.min.y + 1e-6 &&
        p.y < c.bounds.max.y - 1e-6 &&
        p.z > c.bounds.min.z + 1e-6 &&
        p.z < c.bounds.max.z - 1e-6,
    );
  assert.equal(pointInAnyRockBox({ x: 0, y: -6.5, z: 0 }), false, "lower gallery interior must be free of rock collision");
  assert.equal(pointInAnyRockBox({ x: 0, y: -0.5, z: 0 }), false, "upper gallery interior must be free of rock collision");
  assert.equal(pointInAnyRockBox({ x: 0, y: -3.5, z: 0 }), true, "3 m rock slab between crossing galleries must remain solid");

  // Hollowed interior drawings exist and carry roughness-displaced geometry apart for floor vs wall.
  const lowerHollowDraw = mineState.drawings.find((d) => d.placement === "mine/rock/hollow/lower");
  assert.ok(lowerHollowDraw !== undefined);
  const floorPart = lowerHollowDraw!.model.parts.find((p) => p.id === "floor");
  const wallPart = lowerHollowDraw!.model.parts.find((p) => p.id === "walls");
  assert.ok(floorPart && floorPart.geometry.type === "mesh");
  assert.ok(wallPart && wallPart.geometry.type === "mesh");
  let maxFloorDev: number = 0;
  for (let i: number = 1; i < floorPart!.geometry.mesh.positions.length; i += 3) {
    maxFloorDev = Math.max(maxFloorDev, Math.abs(floorPart!.geometry.mesh.positions[i]! - (-8)));
  }
  assert.ok(maxFloorDev > 0 && maxFloorDev <= 0.02 + 1e-9, `floor roughness displacement ${maxFloorDev} must lie in (0, 0.02]`);

  // Stacked floor layers resolve through public environmentGround (both per-region and host stacked below queries).
  const ground = environmentGround(
    mineState.patches,
    new Set(mineState.layout.spaces.map((s) => s.id)),
  );
  assert.equal(ground({ spaceId: "mine/lower", x: 0, z: 0 })?.height, -8);
  assert.equal(ground({ spaceId: "mine/upper", x: 0, z: 0 })?.height, -2);
  assert.equal(ground({ spaceId: "mine/rock", x: 0, z: 0, below: 0 })?.height, -2);
  assert.equal(ground({ spaceId: "mine/rock", x: 0, z: 0, below: -4 })?.height, -8);
  // Terrain ground stays solid above un-mouthed center (0, 0) and opens at mouth shaft (0, -9.5).
  assert.equal(ground({ spaceId: "mine/parcel", x: 0, z: 0, below: 5 })?.height, 4);
  assert.equal(ground({ spaceId: "mine/parcel", x: 0, z: -9.5, below: 5 })?.height, -2);

  // Free-standing swept duct publishes walkable floor layer and display shell without cave naming.
  assert.ok(mineState.drawings.some((d) => d.placement === "mine/duct"));
  const ductGround = ground({ spaceId: "mine/duct", x: 25, z: 0 });
  assert.ok(ductGround !== null && Math.abs(ductGround.height - 3.5) < 1e-6);

  // Mouth traversal portals and bidirectional links connect host exterior <-> gallery interior.
  assert.ok(mineState.portals.some((p) => p.id === "mine/rock/mouths/m-lower"));
  assert.ok(mineState.portals.some((p) => p.id === "mine/lower/mouths/m-lower"));
  assert.ok(
    mineState.links.some(
      (l) => l.from === "mine/rock/mouths/m-lower" && l.to === "mine/lower/mouths/m-lower",
    ),
  );
  assert.ok(
    mineState.links.some(
      (l) => l.from === "mine/lower/mouths/m-lower" && l.to === "mine/rock/mouths/m-lower",
    ),
  );

  // Unknown hollowing path reports an explicit fault while keeping valid sibling hollow intact.
  const missingFaults: { readonly segments: readonly (string | number)[]; readonly message: string }[] = [];
  const partialHollow = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "partial",
        entries: [
          {
            type: "place",
            id: "good",
            place: {},
            content: {
              type: "enclosed",
              extrude: { outline: { type: "rectangle", x: -2, z: -2, width: 4, depth: 4 }, base: 1, height: 2 },
            },
          },
          {
            type: "place",
            id: "block",
            place: {},
            content: {
              type: "mass",
              outline: { type: "rectangle", x: -5, z: -5, width: 10, depth: 10 },
              height: 6,
              finish: { color: "#444444", material: "stone" },
              hollows: [["missing-region"], ["good"]],
            },
          },
        ],
      },
    },
    digestTestContent,
    (f) => missingFaults.push({ segments: f.segments, message: f.message }),
  );
  assert.equal(missingFaults.length, 1);
  assert.deepEqual(missingFaults[0]!.segments, ["entries", "block", "content", "hollows", 0]);
  assert.ok(missingFaults[0]!.message.includes("missing-region"));
  assert.equal(partialHollow.hollows?.length, 1);
  assert.equal(partialHollow.hollows![0]!.floorLayers.length, 1);
  assert.equal(Object.hasOwn(partialHollow.hollows![0]!, "floorAt"), false);
  assert.equal(Object.hasOwn(partialHollow.hollows![0]!, "faults"), false);
  assert.deepEqual(structuredClone(partialHollow.hollows), partialHollow.hollows);

  // 5. Work bound (#8838): querying gallery 0 reads ZERO triangles of distant galleries at N and 2N!
  const readsAtScale: number[] = [];
  for (const distantCount of [15, 30]) {
    const regions = [lowerGallery];
    for (let i: number = 0; i < distantCount; ++i) {
      regions.push(
        buildEnclosedRegion({
          spaceId: `distant-${i}`,
          path: [`distant-${i}`],
          declarationIndex: i + 1,
          spec: {
            extrude: {
              outline: { type: "rectangle", x: 100 + i * 10, z: 100, width: 4, depth: 4 },
              base: -8,
              height: 3,
            },
          },
        }).record,
      );
    }
    const hm = prepareHollowedMatter({
      hostId: "massif",
      hostBounds: { min: { x: -20, y: -20, z: -20 }, max: { x: 600, y: 10, z: 200 } },
      regions,
    });
    const touchedSpaces = new Set<string>();
    const sample = hm.floorAt({ x: 0, y: -7.5, z: 0 }, (sid) => touchedSpaces.add(sid))!;
    assert.equal(sample.spaceId, "mine/lower");
    assert.deepEqual([...touchedSpaces], ["mine/lower"]);
    readsAtScale.push(sample.trianglesRead);
    const totalTris = hm.floorLayers.reduce((sum, l) => sum + l.triangles.length, 0);
    // Negative control: scanning all gallery triangles grows linearly with distantCount.
    assert.ok(totalTris > sample.trianglesRead);
  }
  assert.equal(readsAtScale[0], readsAtScale[1]);
});

test("indexes shot occurrences by pass volume and opaque cover", (): void => {
  // #8819 Geometry occurrence index backed by `collisionIndex`:
  // N vs 2N distant houses -> alley shot prepares constant local occurrences;
  // behind-camera shadow caster stays in shadow pass; closed opaque room hidden ONLY in beauty pass;
  // unknown-bounds occurrence is always conservatively kept.
  type Placement = IAutoMovieCompiledEnvironment["placements"][number];
  const makeHouse = (id: string, x: number, z: number): Placement => ({
    id,
    entryId: id,
    path: [id],
    iterations: [],
    frame: environmentFrame({ x, y: 0, z }),
    model: null,
    bounds: { min: { x: x - 2, y: 0, z: z - 2 }, max: { x: x + 2, y: 6, z: z + 2 } },
    anchored: true,
    anchoredParts: [],
  });
  const counts: number[] = [];
  for (const distantCount of [20, 40]) {
    const placements: Placement[] = [
      makeHouse("alley-house", 0, 5),
      makeHouse("closed-room-chair", 1, 6),
      makeHouse("behind-camera-tower", 0, -10),
      {
        id: "unknown-bounds",
        entryId: "unknown-bounds",
        path: ["unknown-bounds"],
        iterations: [],
        frame: environmentFrame(),
        model: null,
        bounds: null,
        anchored: true,
        anchoredParts: [],
      },
      ...Array.from({ length: distantCount }, (_, i) => makeHouse(`far-${i}`, 200 + i * 10, 200)),
    ];
    const index = prepareOccurrenceIndex(placements);
    const beautyVol = { min: { x: -5, y: 0, z: 0 }, max: { x: 5, y: 10, z: 12 } };
    const shadowVol = { min: { x: -5, y: 0, z: -15 }, max: { x: 5, y: 10, z: 12 } };

    // Beauty-only pass hides proven opaque-covered room, drops behind-camera & distant houses, keeps unknown bounds.
    const beautyOnly = index.selectForShot({
      passes: [{ kind: "beauty", volume: beautyVol }],
      provenBeautyHidden: new Set(["closed-room-chair"]),
    });
    assert.deepEqual(
      beautyOnly.map((p) => p.id).sort((a, b) => a.localeCompare(b)),
      ["alley-house", "unknown-bounds"],
    );

    // Multi-pass (beauty + shadow + structural): keeps behind-camera shadow caster AND closed-room structural item!
    const multiPass = index.selectForShot({
      passes: [
        { kind: "beauty", volume: beautyVol },
        { kind: "shadow", volume: shadowVol },
        { kind: "structural", volume: beautyVol },
      ],
      provenBeautyHidden: new Set(["closed-room-chair"]),
    });
    assert.deepEqual(
      multiPass.map((p) => p.id).sort((a, b) => a.localeCompare(b)),
      ["alley-house", "behind-camera-tower", "closed-room-chair", "unknown-bounds"],
    );
    counts.push(multiPass.length);
    // Negative control: preparing whole environment grows with distantCount.
    assert.ok(placements.length > multiPass.length);
  }
  assert.equal(counts[0], counts[1]);
});
