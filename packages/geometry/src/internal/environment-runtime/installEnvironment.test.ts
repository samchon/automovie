import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMoviePartSpace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieRoutePlan,
  IAutoMovieSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { cosBinary64, hypotBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { familyFinding } from "../family/familyFinding";
import { modelForms } from "../model-form/modelForms";
import { ENVIRONMENT_MODEL } from "../model-runtime/ENVIRONMENT_MODEL";
import type { IModelInput } from "../model-runtime/IModelInput";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { LENT_PRODUCT } from "../model-runtime/LENT_PRODUCT";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { assembleModel } from "../model-runtime/assembleModel";
import { modelReader } from "../model-runtime/modelReader";
import { pathNode } from "../path-tree/pathNode";
import { digestPlainContent } from "../plain-content/digestPlainContent";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { multiply } from "../rotation/quaternion/multiply";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { digestTestContent } from "../test/model/digestTestContent";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";
import { saloonSpace } from "../test/part-model/saloonSpace";
import { createWaveLaw } from "../test/water/createWaveLaw";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { environmentElementResults } from "./environmentElementResults";
import { environmentFinding } from "./environmentFinding";
import { environmentInput } from "./environmentInput";
import { environmentLayout } from "./environmentLayout";
import { installEnvironment } from "./installEnvironment";
import { isUprightFrame } from "./isUprightFrame";
import { layerQuery } from "./layerQuery";
import { placedModelPath } from "./placedModelPath";
import { planLinkRoute } from "./planLinkRoute";
import { regionAtPoint } from "./regionAtPoint";
import { routeLink } from "./routeLink";

const finish = { color: "#bbbbbb" };
const entries = [
  { type: "place", id: "block", content: { type: "mass", height: 1, finish, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } } },
  { type: "place", id: "land", content: { type: "terrain", width: 20, depth: 20, tolerance: 0.01, finish, relief: { type: "plane", risePerX: 0.1 } } },
] as unknown as readonly IAutoMovieEnvironmentEntry[];

/**
 * A yard of a block on a slope whose layout is kept by its key, as a session keeps it. It counts how
 * often the placements of the kept layout and the borders of its patches are read.
 */
function yard(
  space?: IAutoMoviePartSpace,
  resolve?: Parameters<typeof installEnvironment>[1],
  resolveUse?: Parameters<typeof installEnvironment>[2],
  modelView?: ReturnType<typeof createCachedModelHarness>["view"],
  prepareWaves?: Parameters<typeof installEnvironment>[4],
) {
  let current = entries;
  const counts = { sources: 0, snapshots: 0, spaces: 0, borders: 0, solids: 0 };
  const watched = (state: IEnvironmentState): IEnvironmentState => {
    const { layout: { placements, spaces, ...layout }, patches, collisions } = state;
    return { ...state,
      layout: { ...layout,
        get placements() { ++counts.snapshots; return placements; },
        get spaces() { ++counts.spaces; return spaces; },
      },
      get collisions() { ++counts.solids; return collisions; },
      patches: patches.map((patch) => ({ ...patch, support: Object.defineProperty({ ...patch.support }, "boundary",
        { enumerable: true, get: () => { ++counts.borders; return patch.support.boundary; } }) })) };
  };
  const context = {
    digest: digestTestContent,
    member: () => ({ id: "yard", field: (name: string) => name === "entries" ? { value: (++counts.sources, current) }
      : name === "space" && space ? { value: space } : undefined }),
  };
  const kept: Map<string, unknown> = new Map();
  type Definition = { name: string; key?: (input: unknown) => unknown; execute: (context: unknown, asked: { input: unknown }) => { value: unknown } };
  const registry = {
    register: (definition: Definition) => (_: unknown, asked: { input: unknown }) => {
      const key = definition.name === "environment.source"
        ? definition.name + digestTestContent(asked.input)
        : definition.key && definition.name + String(definition.key(asked.input));
      if (key !== undefined && kept.has(key)) return kept.get(key);
      const answer = definition.execute(context, asked);
      const result = definition.name === "environment.layout"
        ? { ...answer, value: watched(answer.value as IEnvironmentState) }
        : answer;
      if (key !== undefined) kept.set(key, result);
      return result;
    },
  } as unknown as IAutoMovieCompilerRegistry;
  const request = {
    ...((modelView || resolve || resolveUse) && { model: modelView ?? createCachedModelHarness().view }),
    run: (_: unknown, ask: (context: unknown) => unknown) => ask(context),
  } as unknown as IAutoMovieCompilerRequest;
  const install = AutoMovieGeometryEnvironment.install(registry, resolve, resolveUse, undefined, prepareWaves);
  return { counts, environment: install(request), edit(next: typeof entries) {
    current = next;
    for (const key of kept.keys()) if (key.startsWith("environment.source")) kept.delete(key);
  } };
}

test("omits the whole absent branch before binding and leaves row names local", () => {
  const box = (width: number) => ({ part: {
    type: "leaf", ports: {}, element: { shape: { type: "box", width, height: 0.4, depth: 0.4 },
      material: "wood", weight: { type: "measured", kg: 1 } },
  } } as const);
  let calls = 0;
  const { environment, edit } = yard(undefined, undefined, (_, { id, use }) => {
    ++calls;
    return AutoMovieGeometryModel.assemblePart({ id, root: use });
  });
  for (const count of [4, 8]) for (const present of [false, true, false]) {
    const seat = (i: number) => "seat/" + i;
    edit([{ type: "place", id: "room", content: {
      type: "furnishing", room: { type: "size", width: 32, depth: 12 },
      absent: ["host"],
      pieces: Array.from({ length: count }, (_, i) => ({
        id: seat(i), model: box(0.25 + 0.01 * i),
        relation: { type: "beside", piece: i + 1 === count ? "host" : seat(i + 1), side: "left", gap: 1 },
      })),
      ...(present && { overrides: { [seat(count - 1)]: { type: "at", at: { x: 0, z: 0 } } } }),
      rows: [{ id: "row", keys: ["first"], wall: "-z", lead: "host",
        pieces: [{ id: "host", model: box(0.5), relation: { type: "at", at: { x: 0, z: 0 } } }] }],
    } }]);
    calls = 0;
    const result = environment.compile("yard");
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    assert.equal(calls, present ? count + 1 : 1);
    const paths = result.value.placements.map(({ path }) => path[1]).sort();
    assert.deepEqual(paths, ["row-first", ...(present ? Array.from({ length: count }, (_, i) => seat(i)) : [])]);
  }
});

test("loads only the selected row and outline models through installEnvironment", () => {
  const box = (width: number) => ({ part: {
    type: "leaf", ports: {}, element: { shape: { type: "box", width, height: 0.4, depth: 0.4 },
      material: "wood", weight: { type: "measured", kg: 1 } },
  } } as const);
  const absent = { part: { type: "reference", target: "part-model", id: "unused" } } as const;
  const { environment, edit } = yard(undefined, undefined, (_, { id, use }) =>
    AutoMovieGeometryModel.assemblePart({ id, root: use }));
  for (const keys of [["A/B", "C"], ["C", "A/B"], ["A/B", "C"]] as const) {
    edit([{ type: "place", id: "room", content: {
      type: "furnishing", room: { type: "size", width: 12, depth: 12 },
      pieces: [
        { id: "host", model: box(2), relation: { type: "at", at: { x: 0, z: 0 } } },
        { id: "seat", model: absent, relation: { type: "outline", of: "host",
          keys, gap: 1, facing: "toward", byKey: { C: box(0.3), "A/B": box(0.4) } } },
      ],
      rows: [{ id: "bank", keys, wall: "-z", gap: 0.2, lead: "drawer",
        pieces: [{ id: "drawer", model: absent, relation: { type: "at", at: { x: 0, z: 0 } } }],
        byKey: { C: { drawer: box(0.6) }, "A/B": { drawer: box(0.8) } },
      }],
    } }]);
    const answer = environment.compile("yard");
    assert.ok(answer.success, answer.success ? "" : JSON.stringify(answer.errors));
    assert.deepEqual(answer.value.placements.map(({ path }) => path), [
      ["room", "host"], ...keys.map((key) => ["room", "seat", key]),
      ...keys.map((key) => ["room", "bank-" + key]),
    ]);
  }
});

test("rejects a building opening as a furnished room through installEnvironment", () => {
  const { environment, edit } = yard();
  const { layout } = saloonSpace("wing");
  edit([...layout.entries,
    { type: "place", id: "chairs", content: { type: "furnishing",
      room: { type: "room", room: ["wing", "ground", "saloon"] } } },
  ]);
  const answer = environment.compile("yard");
  assert.ok(!answer.success);
  assert.ok(answer.errors.some(({ segments }) => segments.at(-1) === "room"));
  assert.ok(answer.value?.spaces.some(({ path }) => path.at(-1) === "hall"));
});

test("keeps literal child port names on detours through repeated and rotated spaces", () => {
  const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] } as const);
  const cell: IAutoMoviePartSpace = {
    type: "space", id: "unit",
    places: [{ name: "pad", frame: frame(0), use: { part: {
      type: "leaf", element: { shape: { type: "box", width: 1, height: 1, depth: 1 },
        material: "wood", weight: { type: "measured", kg: 2 } },
      ports: { top: { frame: frame(0.5), accepts: "support" } },
    } } }],
    ports: {
      wait: { anchor: ["pad", "top"], accepts: "support" },
      queue: { anchor: ["pad", "top"], accepts: "both" },
    },
  };
  const space: IAutoMoviePartSpace = {
    type: "space", id: "line", places: [],
    children: [
      { name: "west", space: cell, frame: { xyz: [-2, 0, 0], xyzw: [0, 1, 0, 0] } },
      { name: "bay", space: cell, repeat: { keys: ["a", "b"],
        byKey: { b: { space: { ...cell, ports: {
          ...cell.ports, center: { anchor: ["pad"], accepts: "both" },
        } } } },
        relation: { type: "grid", columns: 2, stepX: 3, stepZ: 3 } } },
    ],
    links: [
      { id: "first", from: ["west", "wait"], to: ["bay", "a", "queue"], direction: "forward", duration: 0 },
      { id: "second", from: ["bay", "a", "queue"], to: ["bay", "b", "wait"], direction: "forward", duration: 2.01 },
      { id: "shortcut", from: ["west", "queue"], to: ["bay", "b", "wait"], direction: "forward" },
      { id: "step", from: ["bay", "b", "wait"], to: ["bay", "b", "center"], direction: "forward" },
    ],
  };
  const { environment } = yard(space, (_, key) => {
    const result = AutoMovieGeometryModel.resolvePartSpace({ space: key.space });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    return { success: true, value: result.value };
  });
  const graph = environment.routeGraph("yard");
  assert.ok(graph.success);
  assert.deepEqual(graph.value.links.map(({ connectorId, from, to, length }) => [connectorId, from, to, length]), [
    ["first", "yard/west/wait", "yard/bay/a/queue", 3],
    ["second", "yard/bay/a/queue", "yard/bay/b/wait", 3],
    ["shortcut", "yard/west/queue", "yard/bay/b/wait", 6],
    ["step", "yard/bay/b/wait", "yard/bay/b/center", 0.5],
  ]);
  assert.deepEqual(graph.value.links.map((l) => l.duration), [0, 2.01, undefined, undefined]);
  const anchors = environment.anchors("yard");
  assert.ok(anchors.success);
  assert.deepEqual(anchors.value.filter(({ path }) => path.at(-1) === "queue")
    .map(({ path, frame }) => [path, frame.position.x]), [
    [["bay", "a", "queue"], 0.5], [["west", "queue"], -2.5],
  ]);
});

test("a riding child publishes its moved anchors, bounds and solids on the original revision", () => {
  const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] } as const);
  const use = { part: {
    type: "leaf", element: { shape: { type: "box", width: 1, height: 1, depth: 1 },
      material: "wood", weight: { type: "measured", kg: 2 } },
    ports: { deck: { frame: frame(0.5), accepts: "both" } },
  } } as const;
  const space: IAutoMoviePartSpace = {
    type: "space", id: "dock",
    places: [{ name: "ship", frame: frame(-4), use }],
    children: [{
      name: "bay", ride: { part: ["ship"], port: "deck" },
      repeat: { keys: ["near", "far/end"], relation: { type: "grid", columns: 2, stepX: 3, stepZ: 3 } },
      space: { type: "space", id: "unit", places: [{ name: "lamp", frame: frame(1), use }] },
    }],
  };
  const make = () => yard(space, (_, key) => {
    const result = AutoMovieGeometryModel.resolvePartSpace({ space: key.space });
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    return { success: true, value: result.value };
  });
  const { environment, edit, counts } = make();
  edit([]);
  const base = environment.compile("yard").value!;
  const prepared = environment.prepareRiding!(base);
  assert.ok(prepared.success);
  assert.deepEqual(prepared.value.bindings.map((item) => [item.path, item.portFrame?.position.x]),
    [[["bay", "near"], 0.5], [["bay", "far/end"], 0.5]]);
  const at = (x: number) => prepared.value.read(base, (path) =>
    path[0] === "bay" && path[1] === "far/end" && x !== 0
      ? { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
      : undefined);
  const path = ["bay", "far/end", "lamp"] as const;
  const rest = environment.anchor({ environment: base, path }).value!;
  const world = environment.collisionWorld(base);
  const before = counts.sources;
  const moved = at(5);
  assert.ok(moved.success);
  assert.notEqual(moved.value.key, base.key);
  const first = base.placements.find((item) => item.path[1] === "far/end")!;
  const next = moved.value.placements.find((item) => item.id === first.id)!;
  assert.equal(next.frame.position.x, first.frame.position.x + 5);
  assert.equal(next.bounds!.min.x, first.bounds!.min.x + 5);
  assert.equal(environment.anchor({ environment: moved.value, path }).value!.frame.position.x, rest.frame.position.x + 5);
  assert.equal(environment.anchor({ environment: base, path }).value!.frame.position.x, rest.frame.position.x);
  assert.deepEqual(moved.value.placements.filter((item) => item.id !== next.id),
    base.placements.filter((item) => item.id !== first.id));
  const shifted = environment.collisionWorld(moved.value);
  assert.ok(world.success && shifted.success);
  assert.notDeepEqual(shifted.value.anchored, world.value.anchored);
  assert.ok(environment.routeGraph(moved.value).success);
  assert.ok(environment.sights(moved.value).success);
  assert.ok(environment.display(moved.value).success);
  assert.deepEqual(prepared.value.read(moved.value, () => undefined).value, base);
  assert.deepEqual(at(0).value, base);
  assert.deepEqual(at(5), moved);
  assert.equal(counts.sources, before);
  assert.equal(prepared.value.read({ ...base }, () => undefined).success, false);
  assert.equal(prepared.value.read(make().environment.compile("yard").value!, () => undefined).success, false);
});

test("installed lift keeps its casing when the doors meet the ends of the shaft", () => {
  const frame = (y: number) => ({ xyz: [0, y, 0], xyzw: [0, 0, 0, 1] } as const);
  const model = { part: {
    type: "assembly", base: "sill",
    uses: {
      sill: { part: { type: "frame", ports: { middle: { frame: frame(1), accepts: "both" } },
        // A computed sill can differ from the cab floor by a few rounding units.
        sites: { gate: { frame: frame(4 * Number.EPSILON), surface: { type: "rectangle", width: 0.9, depth: 0.04 },
          width: 0.9, height: 2 } } } },
      panel: { part: { type: "leaf", ports: { middle: { frame: frame(0), accepts: "both" } },
        element: { shape: { type: "box", width: 1, height: 2, depth: 0.04 },
          material: "wood", weight: { type: "measured", kg: 8 } } } },
    },
    joins: { mount: { type: "fixed", from: { use: "sill", name: "middle" },
      to: { use: "panel", name: "middle" } } },
    ports: {}, sites: { gate: { use: "sill", name: "gate" } },
  } } as const;
  const { environment, edit } = yard(undefined, undefined, (_, { id, use }) =>
    AutoMovieGeometryModel.assemblePart({ id, root: use }));
  for (const extra of [0, 0.001]) {
    edit([{ type: "place", id: "lift", content: {
      type: "carrier", way: { direction: { x: 0, y: 1, z: 0 }, before: extra, after: extra },
      cars: [{ id: "cab", model, rest: "low", entrances: { front: { site: "gate" } } }],
      casing: { clearance: 0.15, wall: 0.05, finish },
      stops: ["low", "high"].map((id, i) => ({
        id, at: i * 3, type: "entrance" as const, entrance: "front", gap: 0.15,
        landing: { depth: 1.5, thickness: 0.05, finish },
        doors: { wall: 0.05, fill: { type: "model" as const, model, aperture: "gate" } },
      })),
    } }]);
    const result = environment.compile("yard");
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    assert.ok(result.value.placements.some(({ path }) => path.join("/") === "lift/walls"));
  }
});

function shuttle() {
  const { environment, edit } = yard(undefined, undefined, (_, { id, use }) =>
    AutoMovieGeometryModel.assemblePart({ id, root: use }));
  const side = (sign: number) => ({
    frame: { xyz: [0, 0.5, 0], xyzw: [0, sign * Math.SQRT1_2, 0, Math.SQRT1_2] },
    surface: { type: "rectangle", width: 1, depth: 2 },
  } as const);
  const model = { part: {
    type: "leaf", ports: {},
    element: { shape: { type: "box", width: 2, height: 1, depth: 1 },
      material: "steel", weight: { type: "measured", kg: 120 } },
    sites: { right: side(1), left: side(-1) },
  } } as const;
  const landing = { depth: 0.6, thickness: 0.1, finish };
  const cart = (radius: number): IAutoMovieRoutePlan.IBody => ({
    manners: [{ id: "ride", support: "carrier" }],
    shapes: [{ id: "body", material: "", kind: "capsule", radius, halfLength: 0.4,
      transform: { position: { x: 0, y: 0.55, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
    contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.7, step: 0.3, gap: 0.1,
  });
  return { environment, edit, model, landing, body: cart(0.15), cart };
}

test("keeps a threshold stop fixed before a new corner", () => {
  const { environment, edit, model, landing, body } = shuttle();
  for (const [x, z, numeric] of [[0, 10, false], [10, 10, true], [10, 10, false],
    [0, 20, false], [0, 10, false]] as const) {
    const points = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 10 }];
    if (x || z !== 10) points.push({ x, y: 0, z });
    edit([{
      id: "dock", type: "place",
      place: { offset: { x: 1, y: 0.5, z: 5 }, turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
      content: { type: "mass", height: 1, finish, outline: { type: "rectangle", x: 2, z: 2, width: 1, depth: 1 } },
    }, {
      id: "shuttle", type: "place", content: {
        type: "carrier", way: { join: "straight", points }, level: true,
        cars: [{ id: "car", model, rest: "dock" }],
        stops: [{ id: "dock", at: numeric ? 5 : ["dock"], site: "right", landing },
          { id: "next", at: 8, site: "right", landing }],
      },
    }]);
    const compiled = environment.compile("yard");
    assert.ok(compiled.value);
    const key = { environment: compiled.value, path: ["shuttle"] } as const;
    const track = environment.track(key);
    assert.equal(track.value?.stops.dock, 5);
    assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
    const stops = environment.fixture(key).value!.stops!;
    assert.equal(stops[0]!.frame.position.z, 5);
    assert.ok(environment.linkRoute({
      environment: compiled.value, from: stops[0]!.portalId, to: stops[1]!.portalId, body,
    }).success);
  }
});

test("keeps coincident open stops on their own section", () => {
  const { environment, edit, landing, model, body } = shuttle();
  for (const [length, reverse] of [[20, false], [30, true], [20, false]] as const) {
    const stops = [{ id: "left", at: 5, site: "left", landing },
      { id: "right", at: 5, site: "right", landing }, { id: "far", at: 15, site: "right", landing }];
    edit([{ id: "shuttle", type: "place", content: {
      type: "carrier", way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: length }] },
      cars: [{ id: "car", model, rest: "left" }], stops: reverse ? stops.reverse() : stops,
    } }]);
    const compiled = environment.compile("yard");
    assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
    const fixture = environment.fixture({ environment: compiled.value, path: ["shuttle"] }).value!;
    assert.equal(fixture.stops!.length, 3);
    const graph = environment.routeGraph(compiled.value).value!;
    const local = graph.links.filter((link) => !link.from.includes("/far/") && !link.to.includes("/far/"));
    assert.equal(local.length, 2);
    for (const { from, to, sections, length: distance } of local) {
      assert.equal(sections[0]!.points.length, 2);
      assert.ok(Math.abs(distance - 2) < 1e-9);
      assert.ok(environment.linkRoute({ environment: compiled.value, from, to, body }).success);
    }
  }
});

test("boards through the effective landing door passage", () => {
  const pin = (y: number) => ({
    frame: { xyz: [0, y, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] }, accepts: "both",
  } as const);
  const door = { part: {
    type: "assembly", base: "post",
    uses: {
      post: { part: { type: "frame", ports: { track: pin(1) }, sites: {
        gate: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
          surface: { type: "rectangle", width: 1, depth: 0.04 }, width: 1, height: 2 },
      } } },
      panel: { part: { type: "leaf", ports: { pin: pin(0) },
        element: { shape: { type: "box", width: 1, height: 2, depth: 0.04 },
          material: "wood", weight: { type: "measured", kg: 8 } } } },
    },
    joins: { move: { type: "slide", from: { use: "post", name: "track" },
      to: { use: "panel", name: "pin" }, range: [-1, 1], home: 0 } },
    sites: { gate: { use: "post", name: "gate" } }, controls: { travel: { joint: "move" } },
  } } as const;
  const read = ({ environment, edit, model, landing, cart }: ReturnType<typeof shuttle>, travel?: number) => {
    const fill = { type: "model", model: door, aperture: "gate", joints: ["travel"],
      ...(travel === undefined ? {} : { values: { travel } }) } as const;
    edit([{ id: "shuttle", type: "place", content: {
      type: "carrier", way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }] },
      cars: [{ id: "car", model, rest: "A", open: true }],
      stops: [
        { id: "A", at: 5, site: "right", landing, doors: { fill, wall: 0.05 }, gap: 0.2 },
        { id: "B", at: 15, site: "right", landing, gap: 0.2 },
      ],
    } }]);
    const compiled = environment.compile("yard");
    assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
    const key = { environment: compiled.value, path: ["shuttle"] } as const;
    const [a, b] = environment.fixture(key).value!.stops!;
    const graph = environment.routeGraph(compiled.value).value!;
    const canBoard = (radius: number) => environment.linkRoute({
      environment: compiled.value, from: a!.portalId, to: b!.portalId,
      body: cart(radius),
    }).success;
    const portal = graph.portals.find(({ id }) => id === a!.portalId);
    return { stop: a!, portal, links: graph.links, narrow: canBoard(0.15), wide: canBoard(0.3) };
  };
  const kept = shuttle();
  for (const travel of [1, 0.4, 0, -0.4, undefined, 1]) {
    const answer = read(kept, travel);
    assert.deepEqual(answer, read(shuttle(), travel));
    const width = Math.abs(travel ?? 1);
    assert.equal(answer.stop.open, width > 0);
    assert.equal(answer.narrow, width >= 0.3);
    assert.equal(answer.wide, width >= 0.6);
    assert.equal(answer.links.length, width > 0 ? 2 : 0);
    if (width > 0) {
      assert.ok(Math.abs(answer.portal!.width - width) < 1e-9);
      const offset = Math.sign(travel ?? 1) * (1 - width) / 2;
      assert.ok(Math.abs(answer.portal!.frame.position.z - 5 - offset) < 1e-9);
    }
  }
});

test("installed lift selects the resting entrance controls across edits and undo", () => {
  const model = saloonSpace("car").openings![0]!.use;
  const landing = { depth: 1.2, thickness: 0.1, finish };
  const lift = (rest: string): readonly IAutoMovieEnvironmentEntry[] => [{
    type: "place", id: "lift", content: {
      type: "carrier", way: { direction: { x: 0, y: 1, z: 0 } },
      cars: [{ id: "cab", model, rest, open: true, entrances: {
        rear: { site: "way", joints: ["right"] },
        front: { site: "way", joints: ["left"] },
      } }],
      stops: [
        { id: "low", at: 0, type: "entrance", entrance: "front", gap: 1, landing },
        { id: "high", at: 4, type: "entrance", entrance: "rear", gap: 1, landing },
      ],
    },
  }];
  const session = () => yard(undefined, undefined, (_, { id, use }) =>
    AutoMovieGeometryModel.assemblePart({ id, root: use }));
  const kept = session();
  const fixture = (current: ReturnType<typeof session>, rest: string) => {
    current.edit(lift(rest));
    return current.environment.fixture({ environment: "yard", path: ["lift", "cab"] });
  };
  const lower = fixture(kept, "low");
  const upper = fixture(kept, "high");
  assert.ok(lower.success, lower.success ? "" : JSON.stringify(lower.errors));
  assert.ok(upper.success, upper.success ? "" : JSON.stringify(upper.errors));
  assert.equal(lower.value.jointIds.length, 1);
  assert.equal(upper.value.jointIds.length, 1);
  assert.match(lower.value.jointIds[0]!, /leftSwing/);
  assert.match(upper.value.jointIds[0]!, /rightSwing/);
  assert.deepEqual(upper, fixture(session(), "high"));
  assert.deepEqual(fixture(kept, "low"), lower);
});

test("installed readers keep the waiting deck and the second car when one car is staged", () => {
  const { use } = saloonSpace("deck").places[0]!;
  const space: IAutoMoviePartSpace = {
    type: "space", id: "ride",
    ways: [{ id: "rail", way: { join: "straight", points: [
      { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 8 }, { x: 8, y: 0, z: 8 },
    ] }, stops: [{ id: "bend", place: "deck", at: 12 }] }],
    places: [
      { name: "first", use: { part: { type: "leaf",
        element: { shape: { type: "box", width: 2, height: 1, depth: 2 },
          material: "steel", weight: { type: "measured", kg: 50 } },
        ports: {},
        sites: { edge: { frame: { xyz: [-1, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
      } }, along: { way: "rail", rest: 2 } },
      { name: "second", use, along: { way: "rail", rest: 5 } },
      { name: "deck", use, atStop: { way: "rail", stop: "bend", car: "first",
        boarding: "edge", edge: "base", side: "-x", gap: { dimension: "gap" } } },
    ],
  };
  const { environment } = yard(space, (_, key) => {
    const resolved = AutoMovieGeometryModel.resolvePartSpace({
      space: key.space, replacedPaths: [["first"]], bindings: { gap: 0.25 }, units: { gap: "m" },
    });
    assert.ok(resolved.success, resolved.success ? "" : JSON.stringify(resolved.errors));
    return { success: true, value: resolved.value };
  });
  const built = environment.compile("yard");
  assert.ok(built.success, built.success ? "" : JSON.stringify(built.errors));
  const parts = built.value.placements.filter((item) => item.model);
  assert.deepEqual(parts.map((row) => row.path), [["second"], ["deck"]]);
  const anchor = environment.anchor({ environment: built.value, path: ["deck"] });
  assert.ok(anchor.success);
  assert.deepEqual(anchor.value.frame, parts[1]!.frame);
  const { x, z } = anchor.value.frame.position;
  assert.ok(Math.abs(x - 4) < 1e-12 && Math.abs(z - 9.25) < 1e-12);
  const route = environment.track({ environment: built.value, path: ["rail"] });
  assert.ok(route.success);
  assert.deepEqual(route.value.stops, { bend: 12 });
  assert.deepEqual(route.value.rest, { first: 2, second: 5 });
});

test("an environment reports a missing space resolver and still lays its ordinary entries", () => {
  const { environment } = yard({ type: "space", id: "annex", places: [] });
  const result = environment.compile("yard");
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [["unsupported", "space"]]);
  assert.ok(result.value.placements.some(({ path }) => path[0] === "block"));
  const retained = environment.anchors(result.value);
  assert.ok(retained.success && retained.value.length);
  const named = environment.anchors("yard");
  assert.ok(!named.success);
  assert.deepEqual(named.value, retained.value);
  assert.deepEqual(named.errors, result.errors);
  assert.deepEqual(named.warnings, result.warnings);
  const missing = environment.anchor({ environment: result.value, path: ["absent"] });
  assert.ok(!missing.success);
  assert.equal(missing.errors.length, 1);
  assert.match(missing.errors[0]!.reason, /absent/);
});

test("a question reads the kept layout, and only a compile copies it into a snapshot", (): void => {
  const { counts, environment } = yard();
  const first = environment.compile("yard");
  assert.ok(first.success);
  assert.equal(counts.snapshots, 1);

  const ask = (key: string | IAutoMovieCompiledEnvironment) => {
    const [anchors, props, layers] = [environment.anchors(key), environment.props(key), environment.spaceLayers(key)];
    assert.ok(anchors.success && props.success && layers.success);
    return { anchors: anchors.value, props: props.value, layers: layers.value };
  };
  const told = ask("yard");
  for (let i: number = 0; i < 20; ++i) assert.deepEqual(ask("yard"), told);
  assert.deepEqual(ask(first.value), told);
  assert.equal(counts.snapshots, 1);

  // Whoever writes into an answer or a snapshot reaches no other one.
  (told.anchors as unknown as { path: unknown }[])[0]!.path = ["changed"];
  (first.value.placements as unknown as { id: string }[])[0]!.id = "changed";
  const again = environment.compile("yard");
  assert.ok(again.success);
  assert.equal(counts.snapshots, 2);
  assert.notEqual(again.value.placements[0]!.id, "changed");
  assert.notDeepEqual(ask("yard").anchors, told.anchors);
});

test("retains each yard index across edits and rejects descriptor copies of a snapshot", () => {
  const { environment, counts, edit } = yard();
  const first = environment.compile("yard");
  assert.ok(first.success);
  const unread = counts.solids;
  const invalid = environment.collisionWithin({ environment: first.value,
    bound: { min: { x: 1, y: 0, z: 0 }, max: { x: 0, y: 1, z: 1 } } });
  assert.ok(!invalid.success);
  assert.equal(counts.solids, unread);
  const observe = (snapshot: IAutoMovieCompiledEnvironment) =>
    environment.collisionWithin({ environment: snapshot,
      bound: { min: { x: 0.5, y: 0.5, z: 0.5 }, max: { x: 0.5, y: 0.5, z: 0.5 } } });
  const cold = observe(first.value);
  assert.ok(cold.success);
  const before = counts.solids;
  assert.deepEqual(observe(first.value), cold);
  assert.equal(counts.solids, before);
  const moved = entries.slice(1);
  edit(moved);
  const second = environment.compile("yard");
  assert.ok(second.success);
  const prior = counts.solids;
  const without = observe(second.value);
  assert.ok(without.success && without.value.length < cold.value.length);
  assert.deepEqual(observe(second.value), without);
  assert.deepEqual(observe(first.value), cold);
  assert.equal(counts.solids, prior + 1);
  edit(entries);
  const restored = environment.compile("yard");
  assert.ok(restored.success);
  assert.deepEqual(observe(restored.value), cold);
  assert.equal(counts.solids, prior + 1);
  const clone = Object.create(Object.getPrototypeOf(first.value), Object.getOwnPropertyDescriptors(first.value));
  const copy = observe(clone);
  assert.ok(!copy.success);
  assert.deepEqual(copy.errors.map(({ producer, kind }) => [producer, kind]), [["environment.snapshot", "reference"]]);
  assert.equal(yard().environment.anchors(first.value).success, false);
});

test("pose shares path lookups across seeks and isolates edits and undo", () => {
  for (const size of [8, 16]) {
    const blocks: IAutoMovieEnvironmentEntry[] = Array.from({ length: size }, (_, i): IAutoMovieEnvironmentEntry => ({
      type: "place", id: `block${i}`, place: { offset: { x: i * 2, y: 0, z: 0 } },
      content: { type: "terrain", width: 1, depth: 1, finish, tolerance: 0.01,
        relief: { type: "plane", risePerX: 0 } },
    }));
    const states = [
      { path: ["block0"] as const, state: {}, from: 3 },
      { path: ["missing"] as const, state: {} },
    ];
    const current = yard();
    const check = (source: typeof blocks, present: boolean, cold: boolean) => {
      current.edit(source);
      const compiled = current.environment.compile("yard");
      assert.ok(compiled.success);
      const snapshot = compiled.value;
      const fresh = yard();
      fresh.edit(source);
      const reference = fresh.environment.compile("yard");
      assert.ok(reference.success);
      const before = current.counts.snapshots;
      const empty = current.environment.pose({ environment: snapshot });
      assert.deepEqual(empty.value, snapshot);
      const afterEmpty = current.counts.snapshots;
      const expected = fresh.environment.pose({ environment: reference.value, states });
      assert.ok(!expected.success);
      assert.deepEqual(expected.errors.map(({ reason }) => reason), [
        present ? "Placement block0 has no joints" : "Unknown placement block0",
        "Unknown placement missing",
      ]);
      for (const at of [0, 4, 0])
        assert.deepEqual(current.environment.pose({ environment: snapshot, states, at }), expected);
      // One read per published snapshot, plus at most one for the first named state.
      assert.equal(afterEmpty - before, 1);
      assert.ok(current.counts.snapshots - afterEmpty <= 3 + Number(cold), String(current.counts.snapshots - afterEmpty));
      return { snapshot, expected };
    };
    const original = check(blocks, true, true);
    check(blocks.slice(1), false, true);
    const before = current.counts.snapshots;
    assert.deepEqual(current.environment.pose({ environment: original.snapshot, states }), original.expected);
    assert.equal(current.counts.snapshots - before, 1);
    check(blocks, true, false);
  }
});

test("prepared ground readers share layer membership and retain old layers after deletion", () => {
  const { environment, counts, edit } = yard();
  const empty = environment.prepare({ environment: "yard", spaces: [], anchors: [["block"]] });
  assert.ok(empty.success);
  assert.deepEqual(empty.value.anchors.map(({ path }) => path), [["block"]]);
  const unused = counts.spaces;
  const snapshot = environment.compile("yard");
  assert.ok(snapshot.success);
  const spaceId = snapshot.value.spaces[0]!.id;
  const point = { spaceId, x: 3, z: 5 };
  const demand = { spaces: [spaceId, "missing", spaceId, "missing", "absent"], anchors: [] };
  const before = counts.spaces;
  const first = environment.prepare({ environment: snapshot.value, ...demand });
  assert.ok(!first.success && first.value);
  assert.deepEqual(first.errors.map(({ segments }) => segments), [["spaces", 1], ["spaces", 4]]);
  const ground = first.value.read(point);
  assert.ok(ground.success && ground.value);
  assert.equal(ground.value.height, 0.1 * point.x);
  for (const key of ["yard", snapshot.value]) {
    const next = environment.prepare({ environment: key, ...demand });
    assert.ok(!next.success && next.value);
    assert.deepEqual(next.errors, first.errors);
    assert.deepEqual(next.value.batch([point, point]), [ground, ground]);
    assert.deepEqual(environment.ground({ environment: key, ...point }).value, ground.value);
  }
  const used = counts.spaces - before;
  edit(entries.slice(0, 1));
  const removed = environment.prepare({ environment: "yard", ...demand });
  assert.ok(!removed.success && removed.value);
  assert.deepEqual(removed.errors.map(({ segments }) => segments), [["spaces", 0], ["spaces", 1], ["spaces", 4]]);
  assert.ok(!removed.value.read(point).success);
  assert.deepEqual(first.value.read(point), ground);
  edit(entries);
  const restored = environment.prepare({ environment: "yard", ...demand });
  assert.ok(!restored.success && restored.value);
  assert.deepEqual(restored.errors, first.errors);
  assert.deepEqual(restored.value.read(point), ground);
  assert.deepEqual([unused, used], [0, 1]);
});

test("the ground of a layer and the index of the solids are prepared once for all questions", (): void => {
  const { counts, environment } = yard();
  const spaces = environment.compile("yard");
  assert.ok(spaces.success);
  const spaceId: string = spaces.value.spaces[0]!.id;
  const height = (x: number): number => {
    const ground = environment.ground({ environment: "yard", spaceId, x, z: 5 });
    assert.ok(ground.success);
    return ground.value!.height;
  };
  const before: number = height(1);
  const prepared: number = counts.borders;
  for (let x: number = 2; x < 9; ++x) assert.ok(Math.abs(height(x) - before - 0.1 * (x - 1)) < 1e-9);
  assert.equal(counts.borders, prepared);

  const solids: number = counts.solids;
  const near = (x: number) => {
    const found = environment.collisionWithin({ environment: "yard", bound: { min: { x, y: 0.5, z: 0.5 }, max: { x, y: 0.5, z: 0.5 } } });
    assert.ok(found.success);
    return found.value.filter(({ geometry }) => geometry.kind !== "ground").length;
  };
  assert.deepEqual([near(0.5), near(-5), near(0.5)], [1, 0, 1]);
  assert.equal(counts.solids, solids + 1);
});

test("carries placed-model warnings through shared unseeded environment entries", (): void => {
  for (const count of [8, 16]) {
    let compileCount: number = 0;
    const baseScene: IAutoMovieModel = {
      id: "box",
      name: "box",
      origin: "generated",
      body: null,
      asset: null,
      parts: [{
        id: "body",
        name: "body",
        material: null,
        attachedBone: null,
        geometry: { type: "primitive", shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 } },
        transform: identity(),
      }],
      materials: [],
      images: [],
      affordances: [],
    };
    const pub = {
      key: "box-pub",
      model: { id: "box", name: "box" },
    } as unknown as IAutoMovieModelPublication;
    const modelWarnings = (withWarnings: boolean): readonly IAutoMovieCompilerFinding[] =>
      withWarnings
        ? [
            {
              ...familyFinding("model.looks", "missing", ["parts", 0, "color"], null, "Missing color on body.", "State a color."),
              severity: "warning" as const,
              path: "box.parts[0].color",
              sources: [],
            },
            {
              ...familyFinding("model.looks", "missing", ["parts", 0, "roughness"], null, "Missing roughness on body.", "State a roughness."),
              severity: "warning" as const,
              path: "box.parts[0].roughness",
              sources: [],
            },
          ]
        : [];
    const run = (withWarnings: boolean, rows?: readonly string[]) => {
      compileCount = 0;
      const warnings = modelWarnings(withWarnings);
      const placedEntries: IAutoMovieEnvironmentEntry[] = Array.from({ length: count }, (_, i) => ({
        type: "place",
        id: `box_${i}`,
        place: { offset: { x: i, y: 0, z: 0 } },
        content: {
          type: "object",
          model: { type: "reference", target: "model", id: "box" },
        },
      })) as unknown as IAutoMovieEnvironmentEntry[];
      if (rows !== undefined) {
        const piece = (id: string, model = "box") => ({
          id, model: { type: "reference", target: "model", id: model },
          relation: { type: "at", at: { x: 0, z: 0 } },
        } as const);
        placedEntries.splice(0, count, {
          id: "room", type: "place", content: {
            type: "furnishing", room: { type: "size", width: 20, depth: 20 },
            pieces: [piece("one"), piece("two")],
            rows: [
              { id: "chairs", count, aisle: 1, pieces: [piece("seat")] },
              { id: "absent", keys: rows, aisle: 1, pieces: [piece("unit", "missing")] },
            ],
          },
        });
      }
      const modelService = {
        [ENVIRONMENT_MODEL]: () => {
          ++compileCount;
          return { success: true as const, value: pub, ...(warnings.length ? { warnings } : {}) };
        },
        [LENT_PRODUCT]: (_p: unknown, demand: { readonly type: string }) => {
          const val = demand.type === "scene"
            ? baseScene
            : demand.type === "fixedParts"
              ? ["body"]
              : demand.type === "joints"
                ? []
                : demand.type === "statedRig"
                  ? null
                  : { body: [] };
          return { success: true as const, value: val, ...(warnings.length ? { warnings } : {}) };
        },
      } as unknown as IAutoMovieCompilerModel;
      const ctx = {
        digest: digestTestContent,
        member: (target: string, id: string, scope: readonly unknown[] = []) =>
          target === "model" && id === "box" && scope.length === 0
            ? { id: "box", field: () => undefined }
            : target === "environment" && id === "yard"
              ? { id: "yard", field: (name: string) => (name === "entries" ? { value: placedEntries } : undefined) }
              : undefined,
      };
      const req = {
        model: modelService,
        run: (_site: unknown, ask: (context: unknown) => unknown) => ask(ctx),
      } as unknown as IAutoMovieCompilerRequest;
      return environmentInput(req, { target: "environment", id: "yard" });
    };

    const withWarn = run(true);
    assert.ok(withWarn.success);
    assert.equal(compileCount, 1);
    const outgoing: readonly IAutoMovieCompilerFinding[] = withWarn.warnings ?? [];
    assert.equal(outgoing.length, count * 2);
    for (let i: number = 0; i < count; ++i) {
      const firstWarn: IAutoMovieCompilerFinding = outgoing[2 * i]!;
      const secondWarn: IAutoMovieCompilerFinding = outgoing[2 * i + 1]!;
      assert.equal(firstWarn.severity, "warning");
      assert.equal(secondWarn.severity, "warning");
      assert.equal(firstWarn.kind, "dependency");
      assert.equal(secondWarn.kind, "dependency");
      assert.equal(firstWarn.segments[1], `box_${i}`);
      assert.equal(secondWarn.segments[1], `box_${i}`);
    }

    // Positive control: explicit values with zero model warnings emit zero outgoing warnings.
    const clean = run(false);
    assert.ok(clean.success);
    assert.equal(clean.warnings?.length ?? 0, 0);
    const furniture = run(true, []);
    assert.ok(furniture.success, JSON.stringify(furniture.success ? [] : furniture.errors));
    assert.equal(compileCount, 1);
    assert.deepEqual(furniture.warnings!.map((w) => w.segments.slice(3, -3)),
      [["pieces", "one"], ["pieces", "two"], ["rows", "chairs", "pieces", "seat"]]
        .flatMap((path) => [[...path, "model"], [...path, "model"]]));
    const activated = run(false, ["A"]);
    assert.ok(!activated.success);
    assert.deepEqual(activated.errors.map((error) => error.segments),
      [["entries", "room", "content", "rows", "absent", "pieces", "unit", "model"]]);
  }
});

test("isolates shared base warnings from driven pose-preparation warnings and distinguishes distinct fault values", (): void => {
  const baseScene: IAutoMovieModel = {
    id: "door",
    name: "door",
    origin: "generated",
    body: null,
    asset: null,
    parts: [{
      id: "leaf",
      name: "leaf",
      material: null,
      attachedBone: null,
      geometry: { type: "primitive", shape: { type: "box", width: 0.4, height: 0.4, depth: 0.1 } },
      transform: identity(),
    }],
    materials: [],
    images: [],
    affordances: [],
  };
  const pub = { key: "door-pub", model: { id: "door", name: "door" } } as unknown as IAutoMovieModelPublication;
  // Pairs differing in one identity field at a time: iterations ([0] vs [1]), -0 vs 0, Infinity vs null.
  const iter0: IAutoMovieCompilerFinding = {
    ...familyFinding("model.looks", "missing", ["parts", 0, "color"], "same", "Shared reason.", "Fix."),
    severity: "warning",
    path: "door.parts[0].color",
    sources: [],
    iterations: [0],
  };
  const iter1: IAutoMovieCompilerFinding = { ...iter0, iterations: [1] };
  const negZero: IAutoMovieCompilerFinding = { ...iter0, iterations: [], value: -0 };
  const posZero: IAutoMovieCompilerFinding = { ...iter0, iterations: [], value: 0 };
  const infVal: IAutoMovieCompilerFinding = { ...iter0, iterations: [], value: Infinity };
  const nullVal: IAutoMovieCompilerFinding = { ...iter0, iterations: [], value: null };
  const sceneOnlyWarn: IAutoMovieCompilerFinding = {
    ...familyFinding("model.scene", "missing", ["scene", 0], "sceneOnly", "Scene warning.", "Fix."),
    severity: "warning",
    path: "door.scene[0]",
    sources: [],
  };
  const prepWarn: IAutoMovieCompilerFinding = {
    ...familyFinding("model.pose", "range", ["pose"], "prepOnly", "Pose prep warning.", "Fix."),
    severity: "warning",
    path: "door.pose",
    sources: [],
  };
  const runBuilding = (drivenFirst: boolean, values?: Record<string, number> | null) => {
    let prepareCalls: number = 0;
    let membershipReads = 0;
    const states: unknown[] = [];
    const joints = [{
      id: "hinge",
      parent: null,
      kind: "hinge",
      rest: identity(),
      parts: ["leaf"],
      axes: [{ channel: "angle", direction: { x: 0, y: 1, z: 0 }, unit: "deg", home: 0, range: [0, 90] }],
    }];
    const map = joints.map;
    Object.defineProperty(joints, "map", {
      get() {
        ++membershipReads;
        return map;
      },
    });
    const drivenOpening = {
      id: "open_a",
      fill: {
        type: "model",
        model: { type: "reference", target: "model", id: "door" },
        ...(values === null ? {} : { values: values ?? { hinge: 10 } }),
      },
    };
    const idleOpening = {
      id: "open_b",
      fill: {
        type: "model",
        model: { type: "reference", target: "model", id: "door" },
      },
    };
    const makeBuilding = (id: string, x: number) => ({
      type: "place",
      id,
      place: { offset: { x, y: 0, z: 0 } },
      content: {
        type: "building",
        finish: { type: "reference", target: "material", id: "wall" },
        floor: { type: "reference", target: "material", id: "floor" },
        levels: [
          {
            id: "L0",
            openings: drivenFirst ? [drivenOpening, idleOpening] : [idleOpening, drivenOpening],
          },
        ],
      },
    });
    const placedEntries = [
      makeBuilding("house_cold", 0),
      makeBuilding("house_warm", 10),
    ] as unknown as IAutoMovieEnvironmentEntry[];
    const modelService = {
      [ENVIRONMENT_MODEL]: () => ({
        success: true as const,
        value: pub,
        warnings: [iter0, iter1, negZero, posZero, infVal, nullVal],
      }),
      [LENT_PRODUCT]: (_p: unknown, demand: { readonly type: string }) => {
        const val = demand.type === "scene"
          ? baseScene
          : demand.type === "fixedParts"
            ? []
            : demand.type === "joints"
              ? joints
              : demand.type === "statedRig"
                ? null
                : { leaf: [] };
        return demand.type === "scene"
          ? { success: true as const, value: val, warnings: [sceneOnlyWarn] }
          : { success: true as const, value: val };
      },
      prepare: () => {
        ++prepareCalls;
        return {
          success: true as const,
          value: { read: ({ state }: { state: unknown }) => {
            states.push(state);
            return { success: true as const, value: null };
          } },
          warnings: [prepWarn],
        };
      },
    } as unknown as IAutoMovieCompilerModel;
    const ctx = {
      digest: digestTestContent,
      member: (target: string, id: string, scope: readonly unknown[] = []) =>
        target === "model" && id === "door" && scope.length === 0
          ? { id: "door", field: () => undefined }
          : target === "environment" && id === "yard"
            ? { id: "yard", field: (name: string) => (name === "entries" ? { value: placedEntries } : undefined) }
            : undefined,
    };
    const req = {
      model: modelService,
      run: (_site: unknown, ask: (context: unknown) => unknown) => ask(ctx),
    } as unknown as IAutoMovieCompilerRequest;
    const res = environmentInput(req, { target: "environment", id: "yard" });
    return { res, prepareCalls, membershipReads, states };
  };

  const idle = runBuilding(false, null);
  assert.ok(idle.res.success);
  assert.deepEqual([idle.membershipReads, idle.prepareCalls, idle.states], [0, 0, []]);
  const empty = runBuilding(false, {});
  assert.ok(empty.res.success);
  assert.deepEqual([empty.membershipReads, empty.prepareCalls, empty.states], [0, 2, [{}, {}]]);
  const driven = runBuilding(false, { unknown: 3, hinge: 17 });
  assert.ok(driven.res.success);
  assert.deepEqual([driven.membershipReads, driven.states], [2, [{ hinge: [17] }, { hinge: [17] }]]);

  for (const drivenFirst of [true, false]) {
    const { res, prepareCalls } = runBuilding(drivenFirst);
    assert.ok(res.success);
    assert.ok(prepareCalls >= 2, `expected model.prepare to run on both buildings, got ${prepareCalls}`);
    const warns = res.warnings ?? [];
    const cold = warns.filter((w) => w.segments[1] === "house_cold");
    const warm = warns.filter((w) => w.segments[1] === "house_warm");
    // Idle opening (open_b) must NEVER receive prepWarn, only the 7 distinct base warnings.
    const coldIdle = cold.filter((w) => w.segments.includes("open_b"));
    const warmIdle = warm.filter((w) => w.segments.includes("open_b"));
    assert.equal(coldIdle.length, 7, `cold idle got ${coldIdle.length} warnings`);
    assert.equal(warmIdle.length, 7, `warm idle got ${warmIdle.length} warnings`);
    // Driven opening (open_a) gets the 7 distinct base warnings plus prepWarn = 8.
    const coldDriven = cold.filter((w) => w.segments.includes("open_a"));
    const warmDriven = warm.filter((w) => w.segments.includes("open_a"));
    assert.equal(coldDriven.length, 8, `cold driven got ${coldDriven.length} warnings`);
    assert.equal(warmDriven.length, 8, `warm driven got ${warmDriven.length} warnings`);
    // Cold and warm emission order across openings must match identically (grouped per occurrence).
    const orderTag = (list: readonly IAutoMovieCompilerFinding[]): string[] =>
      list.map((w) => {
        const c = w.causes?.[0];
        const v: string = Object.is(c?.value, -0) ? "-0" : String(c?.value);
        return `${String(w.segments[6])}:${v}:${(c?.iterations ?? []).join(",")}`;
      });
    assert.deepEqual(orderTag(cold), orderTag(warm));
  }
});

test("string questions share source assembly until an entry or its findings change", () => {
  const { counts, environment, edit } = yard();
  const before = environment.anchors("yard");
  assert.ok(before.success);
  for (const n of [8, 16]) {
    for (let i = 0; i < n; ++i) assert.deepEqual(environment.anchors("yard"), before);
    assert.equal(counts.sources, 1);
  }
  const duplicate = [...entries, entries[0]!];
  edit(duplicate);
  const failed = environment.anchors("yard");
  assert.ok(!failed.success);
  assert.equal(failed.errors[0]!.kind, "duplicate");
  assert.deepEqual(environment.anchors("yard"), failed);
  assert.equal(counts.sources, 2);
  edit(entries.slice(1));
  const changed = environment.anchors("yard");
  const fresh = yard();
  fresh.edit(entries.slice(1));
  assert.deepEqual(changed, fresh.environment.anchors("yard"));
  assert.notDeepEqual(changed, before);
  assert.equal(counts.sources, 3);
});

describe("retained jointed doors", () => {
  function buildDoorRecord(partCount: number, panel: boolean): IModelRecord {
    const parts = Array.from({ length: partCount }, (_, i) => ({
      id: `leaf_${i}`,
      shape: { type: "box" as const, width: 0.1, height: 0.2, depth: 0.05 },
    }));
    const connections = parts.map(({ id }, i) => ({
      parent: { part: null, offset: { x: 0.2 + i * 0.1, y: 0.5, z: 0 } },
      child: { part: id },
    }));
    const input: IModelInput = {
      id: `door_${partCount}`,
      family: "door",
      name: "door",
      stands: false,
      dimensions: {},
      provenance: { models: {}, bands: {}, figures: {}, units: {} },
      parts,
      connections,
      joints: [
        {
          id: "hinge",
          kind: "hinge",
          ...(panel && { axis: { x: 0, y: -1, z: 0 } }),
          at: { part: null },
          carries: parts.map(({ id }) => id),
          travel: 90,
        },
      ],
      sites: [
        {
          id: "threshold",
          at: { part: "leaf_0", align: { y: "max" } },
          width: 0.6,
          depth: 0.4,
        },
      ],
      materials: [],
      images: [],
      fragments: [],
      lines: [],
      physics: { mass: 10, material: "wood" },
    };
    const issues = new ModelIssues();
    const record = assembleModel(
      input,
      (shape, physical, index) =>
        issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      issues,
    );
    assert.equal(issues.errors.length, 0);
    assert.equal(Object.keys(record.solids).length, partCount);
    return record;
  }

  function createDoorHarness(
    partCount: number, withGround: boolean, warn = false, panel = false, neighbors = 0, retain = false,
    digest = digestTestContent,
  ) {
    const base = buildDoorRecord(partCount, panel);
    let placementReads: number = 0;
    let rangeReads: number = 0;
    let unitReads: number = 0;
    let prepareCalls: number = 0;
    let batchCalls: number = 0;
    let lastScene: readonly unknown[] = [];
    const joint = base.joints[0]!;
    const axis = joint.axes[0]!;
    const countedRecord: IModelRecord = {
      ...base,
      joints: [
        {
          ...joint,
          axes: [
            {
              direction: axis.direction,
              home: axis.home,
              channel: axis.channel,
              get unit() {
                ++unitReads;
                return axis.unit;
              },
              get range() {
                ++rangeReads;
                return axis.range;
              },
            },
          ],
        },
      ],
    };
    const pub: IAutoMovieModelPublication = {
      key: `door-${partCount}-pub`,
      model: base.model,
    };
    let extraNote: number = 0;
    const point = (z: number) => ({ position: { x: 1, y: 1, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
    const layouts = new Map<string, IEnvironmentState>();
    const buildEntries = (): readonly IAutoMovieEnvironmentEntry[] => panel ? [
      { type: "place", id: "door", content: { type: "object",
        model: { type: "reference", target: "model", id: base.model.id },
        anchors: { eye: point(-1), near: point(0.5), far: point(3) } } },
      { type: "place", id: "twin", place: { offset: { x: 10, y: 0, z: 0 } },
        content: { type: "object", model: { type: "reference", target: "model", id: base.model.id } } },
      { type: "place", id: "room", content: { type: "enclosed",
        air: { medium: { scattering: 0.1, absorption: 0, anisotropy: 0 } },
        extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 }, height: 3 },
        sides: [{ id: "leaf", edgeIndex: 0, part: ["door", "hinge"], normal: { x: 0, y: 0, z: 1 },
          outline: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 3, z: 0 }, { x: 0, y: 3, z: 0 }] }] } },
    ] : [
      {
        type: "place",
        id: "floor",
        content: {
          type: "terrain",
          width: 10,
          depth: 10,
          tolerance: 0.1,
          finish,
          relief: { type: "plane", risePerX: 0 },
        },
      },
      {
        type: "place",
        id: "door",
        place: { offset: { x: 0, y: 0, z: 0 } },
        content: {
          type: "object",
          model: { type: "reference", target: "model", id: base.model.id },
          ...(withGround ? { grounds: ["threshold"] } : {}),
        },
      },
      ...Array.from({ length: neighbors }, (_, i) => ({
        type: "place", id: `wall_${i}`, place: { offset: { x: 2 * i + 1, y: 0, z: 0 } },
        content: { type: "mass", height: 2, finish, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } },
      })),
      ...(extraNote > 0
        ? [
            {
              type: "place",
              id: `marker_${extraNote}`,
              place: { offset: { x: 4, y: 0, z: 4 } },
              content: {
                type: "mass",
                height: 0.2,
                finish,
                outline: { type: "rectangle", x: 4, z: 4, width: 0.2, depth: 0.2 },
              },
            },
          ]
        : []),
    ] as unknown as readonly IAutoMovieEnvironmentEntry[];

    const modelService = {
      [ENVIRONMENT_MODEL]: () => ({ success: true as const, value: pub }),
      [LENT_PRODUCT]: (_p: unknown, demand: { readonly type: string }) => {
        const val =
          demand.type === "scene"
            ? base.scene
            : demand.type === "fixedParts"
              ? []
              : demand.type === "joints"
                ? base.joints
                : demand.type === "statedRig"
                  ? null
                  : base.solids;
        return { success: true as const, value: val };
      },
      product: (_p: unknown, demand: { readonly type: string }) => {
        if (demand.type === "solids") return { success: true as const, value: base.solids,
          ...(warn && { warnings: [{ ...familyFinding("model.solids", "range", ["door"], 1,
            "Check the panel.", "Check its size."), severity: "warning" }] }) };
        return { success: true as const, value: null };
      },
      prepare: (_p: unknown, preparation: Parameters<typeof modelReader>[1]) => {
        ++prepareCalls;
        const inner = modelReader(countedRecord, preparation);
        // Count batch state resolutions and poses separately from prepare's copyPlainContent(record.joints).
        rangeReads = 0;
        unitReads = 0;
        return {
          success: true as const,
          value: {
            joints: inner.joints,
            read: inner.read,
            batch: ((requests: Parameters<typeof inner.batch>[0]) => {
              ++batchCalls;
              return inner.batch(requests);
            }) as typeof inner.batch,
          },
        };
      },
    } as unknown as IAutoMovieCompilerModel;

    const kept: Map<string, unknown> = new Map();
    const ctx = {
      digest,
      service: (_name: string, fn: (arg: unknown) => unknown, arg: unknown) => {
        if (arg && typeof arg === "object" && "scene" in arg)
          lastScene = (arg as { readonly scene: readonly unknown[] }).scene;
        return fn(arg);
      },
      member: (target: string, id: string, scope: readonly unknown[] = []) =>
        target === "model" && id === base.model.id && scope.length === 0
          ? { id, field: () => undefined }
          : target === "environment" && id === "yard"
            ? { id: "yard", field: (name: string) => name === "entries" ? { value: buildEntries() }
              : panel && name === "sights" ? { value: ["near", "far"].map((id) => ({
                id, from: ["door", "eye"], to: ["door", id], bound: "at-least", share: 0,
              })) } : undefined }
            : undefined,
    };
    type Def = {
      name: string;
      key?: (input: unknown) => unknown;
      execute: (context: unknown, asked: { input: unknown }, before?: unknown) => { value: unknown };
    };
    const snapshots: environmentElementResults.ISnapshot[] = [];
    const registry = {
      register: (def: Def) => (_: unknown, asked: { input: unknown }) => {
        const key =
          def.name === "environment.source"
            ? def.name + digestTestContent(asked.input)
            : def.key
              ? def.name + String(def.key(asked.input))
              : undefined;
        if (key !== undefined && kept.has(key)) return kept.get(key);
        const answer = def.execute(ctx, asked, retain && def.name === "environment.elements" ? snapshots.at(-1) : undefined);
        if (def.name === "environment.elements" && answer.value)
          snapshots.push(answer.value as environmentElementResults.ISnapshot);
        if (def.name === "environment.layout" && answer.value) {
          const state = answer.value as IEnvironmentState;
          if (panel) layouts.set(state.layout.key, state);
          const { placements } = state.layout;
          answer.value = { ...state, layout: { ...state.layout,
            get placements() { ++placementReads; return placements; },
          } };
        }
        if (key !== undefined) kept.set(key, answer);
        return answer;
      },
    } as unknown as IAutoMovieCompilerRegistry;
    let requests = 0;
    const req = {
      model: modelService,
      run: (_site: unknown, ask: (context: unknown) => unknown) => {
        ++requests;
        return ask(ctx);
      },
    } as unknown as IAutoMovieCompilerRequest;
    const environment = installEnvironment(registry)(req);
    return {
      environment,
      layouts,
      snapshots,
      base,
      reset() {
        rangeReads = 0;
        unitReads = 0;
        prepareCalls = 0;
        batchCalls = 0;
      },
      counts: () => ({ rangeReads, unitReads, prepareCalls, batchCalls }),
      requests: () => requests,
      placementReads: () => placementReads,
      scene: () => lastScene,
      editUnread(next: number) {
        extraNote = next;
        for (const k of kept.keys()) if (k.startsWith("environment.source")) kept.delete(k);
      },
    };
  }

  test.each([8, 16])("prepares one hinge reader for %i retained poses and terrain draws", (count) => {
    const source = createDoorHarness(1, false, false, false, count, true, digestPlainContent);
    const { environment } = source;
    const rest = environment.compile("yard");
    assert.ok(rest.success);
    source.reset();
    const read = environment.preparePose!(rest.value, [["door"], ["door"]]);
    assert.equal(source.counts().prepareCalls, 1);
    const builds = source.snapshots.length;
    const requests = source.requests();
    for (let i = 0; i < count; ++i) {
      const states = [{ path: ["door"] as const, state: { hinge: [i * 5] } }];
      const actual = read({ states });
      const fresh = createDoorHarness(1, false, false, false, count, false, digestPlainContent);
      const expected = fresh.environment.pose({ environment: "yard", states });
      assert.ok(actual.success && expected.success);
      assert.deepEqual(actual.value, expected.value);
      assert.deepEqual(environment.display(actual.value).value, fresh.environment.display(expected.value).value);
      const world = environment.collisionWorld(actual.value).value!;
      const control = fresh.environment.collisionWorld(expected.value).value!;
      assert.deepEqual(world, control);
    }
    assert.equal(source.counts().prepareCalls, 1);
    assert.equal(source.snapshots.length, builds);
    assert.equal(source.requests(), requests);
  });

  test("poses only the selected hinge beside independent static neighbors", () => {
    for (const n of [8, 16]) {
      const { environment, snapshots } = createDoorHarness(1, false, false, false, n, true);
      const rest = environment.compile("yard");
      assert.ok(rest.success);
      const original = environment.collisionWorld(rest.value);
      const bound = { min: { x: -1, y: 0, z: -1 }, max: { x: 3, y: 2, z: 1 } };
      const initial = environment.collisionWithin({ environment: rest.value, bound });
      assert.ok(initial.success);
      const work: number[] = [];
      for (const angle of [90, 30, 60, 0, 90]) {
        const states = [{ path: ["door"] as const, state: { hinge: [angle] } }];
        const posed = environment.pose({ environment: rest.value, states });
        const fresh = createDoorHarness(1, false, false, false, n);
        const control = fresh.environment.pose({ environment: "yard", states });
        assert.ok(posed.success && control.success);
        assert.ok(fresh.snapshots.at(-1)!.counts.elementsLowered >= n);
        assert.deepEqual(posed, control);
        assert.deepEqual(environment.display(posed.value), fresh.environment.display(control.value));
        assert.deepEqual(environment.collisionWorld(posed.value), fresh.environment.collisionWorld(control.value));
        assert.deepEqual(environment.collisionWithin({ environment: posed.value, bound }),
          fresh.environment.collisionWithin({ environment: control.value, bound }));
        assert.deepEqual(environment.anchor({ environment: posed.value, path: ["door", "threshold"] }),
          fresh.environment.anchor({ environment: control.value, path: ["door", "threshold"] }));
        work.push(snapshots.at(-1)!.counts.elementsLowered);
      }
      assert.deepEqual(environment.collisionWithin({ environment: rest.value, bound }), initial);
      assert.deepEqual(environment.collisionWorld(rest.value), original);
      assert.ok(snapshots[0]!.counts.elementsLowered >= n);
      assert.ok(work.every((count) => count <= 1), JSON.stringify(work));
      for (const snapshot of snapshots.slice(1))
        for (let i = 0; i < n; ++i)
          assert.equal(snapshot.elements.get(`wall_${i}`), snapshots[0]!.elements.get(`wall_${i}`));
    }
  });

  test("poses a retained named hinge through reverse seeks without moving its sibling", () => {
    const { environment, layouts } = createDoorHarness(1, false, false, true);
    const rest = environment.compile("yard");
    assert.ok(rest.success, JSON.stringify(rest.success ? [] : rest.errors));
    const states = [0, 30, 60, 90, 0].map((angle, i) => ({
      path: ["door"] as const, state: { hinge: [angle] }, from: [0, 1, 1, 2, 3][i]!,
    }));
    const keys = new Map<number, string>();
    const sibling = environment.anchor({ environment: rest.value, path: ["twin", "threshold"] });
    assert.ok(sibling.success);
    let previous = rest.value;
    for (const at of [0, 1, 2, 3, 2, 1, 0]) {
      const selected = environment.pose({ environment: previous, states, at });
      assert.ok(selected.success, JSON.stringify(selected.success ? [] : selected.errors));
      const posed = selected.value;
      const angle = [0, 60, 90, 0][at]!;
      const other = createDoorHarness(1, false, false, true).environment;
      const fresh = other.pose({
        environment: "yard", states: [{ path: ["door"], state: { hinge: [angle] } }],
      });
      assert.ok(fresh.success);
      assert.deepEqual(posed, fresh.value);
      assert.deepEqual(environment.display(posed), other.display(fresh.value));
      assert.deepEqual(environment.collisionWorld(posed), other.collisionWorld(fresh.value));
      assert.deepEqual(environment.sights(posed), other.sights(fresh.value));
      const probe = { spaceId: "yard/room", agent: { height: 1.7, radius: 0.2 } };
      const walk = environment.walkable({ ...probe, environment: posed });
      assert.ok(walk.success);
      assert.deepEqual(walk, other.walkable({ ...probe, environment: fresh.value }));
      assert.equal(walk.value.regions.some((r) => r.openings.length > 0), angle !== 0);
      const regions = layouts.get(posed.key)!.regions!;
      const air = AutoMovieGeometryEnvironment.prepareEnvironmentAir({ regions });
      for (const z of [-1, 1]) {
        const point = { x: 2, y: 1, z };
        const expected = z < 0 ? null : "yard/room";
        assert.equal(air.mediumAt(point).spaceId, expected);
        assert.equal(regionAtPoint(regions, point)?.spaceId ?? null, expected);
      }
      const graph = environment.routeGraph(posed);
      const faces = environment.roomFaces({ environment: posed, spaceId: "yard/room" });
      const sights = environment.sights(posed);
      assert.ok(graph.success && faces.success && sights.success);
      const width = [0, 2, 4, 0][at]!;
      assert.ok(Math.abs((graph.value.portals[0]?.width ?? 0) - width) < 1e-9);
      assert.ok(Math.abs(faces.value.find((f) => f.id === "room/walls/0")!.normal.z - (4 - width) / 4) < 1e-9);
      assert.deepEqual(sights.value.map((s) => s.share), [Number(angle !== 0), Number(angle === 90)]);
      assert.deepEqual(environment.anchor({ environment: posed, path: ["twin", "threshold"] }), sibling);
      assert.deepEqual(environment.routeGraph(rest.value).value?.portals, []);
      if (keys.has(angle)) assert.equal(posed.key, keys.get(angle));
      keys.set(angle, posed.key);
      previous = posed;
    }
    assert.equal(new Set(keys.values()).size, 3);
    const bad = environment.pose({ environment: rest.value, states: [
      { path: ["unknown"], state: {} }, { path: ["door"], state: { hinge: [60] } },
    ] });
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors[0]!.segments, ["states", 0, "path"]);
    assert.equal(bad.value?.key, keys.get(60));
    const back = environment.pose({ environment: bad.value!, states: [states[3]!], at: 0 });
    assert.ok(back.success);
    assert.equal(back.value.key, rest.value.key);
  });

  test("moved door routes resolve nonempty state once per distinct state with zero setup on unmoved routes (#8249/#8110)", (): void => {
  for (const partCount of [8, 16]) {
    for (const withGround of [false, true]) {
      const h = createDoorHarness(partCount, withGround);
      const compiled = h.environment.compile("yard");
      assert.ok(compiled.success);
      const routeBase = {
        body: {
          shapes: [
            {
              kind: "capsule" as const,
              id: "agent",
              material: "wood",
              radius: 0.25,
              halfLength: 0.6,
              transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          ],
          contacts: [{ x: 0, z: 0 }],
          turning: { radius: 0, courses: [0] },
          slope: 0.5,
          step: 0.2,
          gap: 0.2,
        },
        from: { position: { x: 2, y: 0, z: 4 }, heading: 90 },
        to: { position: { x: 8, y: 0, z: 4 } },
        spacing: 0.5,
        most: 64,
      };

      // Zero setup for no moves.
      h.reset();
      const before = h.placementReads();
      const unmoved = h.environment.route({ environment: compiled.value, ...routeBase, states: [] });
      assert.ok(unmoved.success, JSON.stringify(unmoved.success ? [] : unmoved.errors));
      assert.deepEqual(h.counts(), { rangeReads: 0, unitReads: 0, prepareCalls: 0, batchCalls: 0 });
      assert.equal(h.placementReads(), before);

      // Cold moved door: 1 batch, 1 state resolution (2 range reads: 1 per check), 1 pose across P solids + G pose.
      h.reset();
      const moved45 = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [45] } }],
      });
      assert.ok(moved45.success, JSON.stringify(moved45.success ? [] : moved45.errors));
      assert.deepEqual(h.counts(), { rangeReads: 2, unitReads: 1, prepareCalls: 1, batchCalls: 1 });
      const scene45 = h.scene();
      const doorId: string = compiled.value.placements.find((p) => p.path[0] === "door")!.id;
      const doorShapes = scene45.filter((s) => (s as { entryId: string }).entryId === doorId);
      assert.equal(doorShapes.length, partCount + (withGround ? 1 : 0));

      // Fresh environment snapshot oracle produces identical moved scene and route.
      const fresh = createDoorHarness(partCount, withGround);
      const fresh45 = fresh.environment.route({
        environment: "yard",
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [45] } }],
      });
      assert.ok(fresh45.success);
      assert.deepEqual(fresh45.value, moved45.value);
      assert.deepEqual(fresh45.warnings, compiled.warnings);
      assert.equal(moved45.warnings, undefined);
      assert.deepEqual(fresh.scene(), scene45);

      const preview = h.environment.route({ environment: compiled.value, ...routeBase, states: [
        { path: ["absent"], state: {} }, { path: ["door"], state: { hinge: [45] } },
      ] });
      assert.ok(!preview.success && preview.value);
      assert.deepEqual(preview.value, moved45.value);
      assert.deepEqual(h.scene(), scene45);
      assert.equal(preview.errors.length, 1);
      assert.match(preview.errors[0]!.reason, /absent/);
      const warned = createDoorHarness(partCount, withGround, true);
      const named = warned.environment.route({ environment: "yard", ...routeBase,
        states: [{ path: ["door"], state: { hinge: [45] } }] });
      assert.ok(named.success);
      assert.deepEqual(named.warnings?.map(({ reason }) => reason),
        [...(compiled.warnings ?? []).map(({ reason }) => reason), "Check the panel."]);
      assert.deepEqual(named.value, moved45.value);

      // Changed state (60 deg) resolves once and updates door solids; undo (45 deg) matches cold bit-for-bit.
      h.reset();
      const moved60 = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [60] } }],
      });
      assert.ok(moved60.success);
      assert.deepEqual(h.counts(), { rangeReads: 2, unitReads: 1, prepareCalls: 1, batchCalls: 1 });
      assert.notDeepEqual(h.scene(), scene45);

      h.reset();
      const undone45 = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [45] } }],
      });
      assert.deepEqual(undone45, moved45);
      assert.deepEqual(h.scene(), scene45);

      // Invalid state (out-of-range 120 deg) resolves once and reports dependency error.
      h.reset();
      const invalid = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [120] } }],
      });
      assert.equal(invalid.success, false);
      assert.equal(h.counts().rangeReads, 2);
      assert.equal(h.counts().unitReads, 1);
      assert.ok(invalid.errors.some((e) => e.reason.includes("Coordinate outside travel")));

      // Unread edit changes environment source while retained compiled snapshot stays isolated.
      h.editUnread(1);
      h.reset();
      const retainedAfterEdit = h.environment.route({
        environment: compiled.value,
        ...routeBase,
        states: [{ path: ["door"], state: { hinge: [45] } }],
      });
      assert.deepEqual(retainedAfterEdit, moved45);
      assert.deepEqual(h.scene(), scene45);
      assert.equal(h.counts().rangeReads, 2);
      assert.ok(h.placementReads() - before <= 1, String(h.placementReads() - before));
    }
  }
  });
});

test("environmentInput preserves valid placements when inline admission attaches errors to selection runs", () => {
  const duplicateFinding: IAutoMovieCompilerFinding<"declaration"> = {
    ...familyFinding(
      "environment.declaration",
      "declaration",
      ["entries", 1, "id"],
      "stop",
      "A sibling owns this id.",
      "Choose a distinct id.",
    ),
    path: "$.entries[1].id",
    sources: [],
  };
  const issues = new ModelIssues();
  const boxInput: IModelInput = {
    id: "box",
    family: "model",
    name: "box",
    stands: false,
    dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [
      { id: "body", shape: { type: "box", width: 1, height: 1, depth: 1 }, material: "wood" },
    ],
    connections: [],
    joints: [],
    sites: [],
    materials: [],
    images: [],
    fragments: [],
    lines: [],
    physics: { mass: 1, material: "wood" },
  };
  const record: IModelRecord = assembleModel(
    boxInput,
    (shape, physical, index) =>
      issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
    issues,
  );
  const publication = { key: "box-pub", model: record.model } as IAutoMovieModelPublication;
  const modelService = {
    [ENVIRONMENT_MODEL]: () => ({ success: true as const, value: publication }),
    [LENT_PRODUCT]: (_pub: unknown, demand: { type: string }) => {
      switch (demand.type) {
        case "scene": return { success: true as const, value: record.scene };
        case "fixedParts": return { success: true as const, value: ["body"] };
        case "joints": return { success: true as const, value: [] };
        case "statedRig": return { success: true as const, value: null };
        case "solids": return { success: true as const, value: record.solids };
        default: throw new Error(`Unexpected demand ${demand.type}`);
      }
    },
  } as unknown as IAutoMovieCompilerModel;

  const context = {
    digest: digestTestContent,
    member: (target: string, id: string) =>
      target === "model" && id === "box" ? { id } : undefined,
  };
  const request = {
    model: modelService,
    run: (_site: unknown, ask: (ctx: unknown) => { success: boolean; value: unknown; errors?: readonly IAutoMovieCompilerFinding[] }) => {
      const inner = ask(context);
      return {
        success: false,
        value: inner.value,
        errors: [duplicateFinding, ...(inner.success ? [] : (inner.errors ?? []))],
      };
    },
  } as unknown as IAutoMovieCompilerRequest;

  const result = environmentInput(
    request,
    { target: "environment", id: "yard" },
    () => ({
      success: true,
      value: {
        key: "yard-key",
        source: {
          type: "environment",
          id: "yard",
          entries: [
            { type: "place", id: "stop", place: { offset: { x: 5, y: 0, z: 0 } }, content: { type: "object", model: { type: "reference", target: "model", id: "box" } } },
            { type: "place", id: "missing", place: { offset: { x: 10, y: 0, z: 0 } }, content: { type: "object", model: { type: "reference", target: "model", id: "nobody" } } },
          ],
        } as unknown as IEnvironmentInput["source"],
        placed: [
          {
            type: "place",
            id: "stop",
            still: true,
            uses: [{ model: { type: "reference", target: "model", id: "box" } }],
          },
          {
            type: "place",
            id: "missing",
            still: true,
            uses: [{ model: { type: "reference", target: "model", id: "nobody" } }],
          },
        ],
      },
    }),
  );

  assert.equal(result.success, false);
  assert.ok(result.value !== null);
  assert.deepEqual(result.value.unavailable, ["missing"]);
  assert.equal(
    pathNode(
      result.value.models,
      placedModelPath("stop", { type: "reference", target: "model", id: "box" }),
    ).value?.publication,
    publication,
  );
  // Inline admission finding is deduplicated once rather than repeated per ref; missing ref finding is preserved.
  const duplicates = result.errors.filter((e) => e.reason === "A sibling owns this id.");
  const missingRefs = result.errors.filter((e) => e.kind === "reference" && e.reason === "Missing placed model.");
  assert.equal(duplicates.length, 1);
  assert.equal(missingRefs.length, 1);
});

test("omits unavailable when revision errors involve no missing models", () => {
  const context = {
    digest: digestTestContent,
    member: () => undefined,
  };
  const request = {
    run: (_site: unknown, ask: (ctx: unknown) => unknown) => ask(context),
  } as unknown as IAutoMovieCompilerRequest;
  const result = environmentInput(
    request,
    { target: "environment", id: "yard" },
    () => ({
      success: false,
      errors: [
        familyFinding(
          "environment.declaration",
          "duplicate",
          ["entries", 1, "id"],
          "dup",
          "A sibling owns this id.",
          "Give each entry a distinct id.",
        ),
      ],
      value: {
        key: "yard-key",
        source: {
          type: "environment",
          id: "yard",
          entries: [],
        } as unknown as IEnvironmentInput["source"],
        placed: [],
      },
    }),
  );

  assert.equal(result.success, false);
  assert.ok(result.value !== null);
  assert.equal(result.value.unavailable, undefined);
});

test("answers ground and route in the frame of a turned layer", () => {
  // 1. Numerical acceptance: 60 flat floors at R = 30 m -> 0.0411 m sagitta; 71 floors at R = 50 m for <= 0.05 m.
  const radius: number = 30;
  const count: number = 60;
  const sagitta60: number = layerQuery.ringChordSagitta(radius, count);
  assert.ok(Math.abs(sagitta60 - 0.04111456) < 1e-6, `Expected ~0.0411 m, got ${sagitta60}`);
  assert.equal(layerQuery.minimumRingFloors(50, 0.05), 71);
  assert.ok(layerQuery.ringChordSagitta(50, 70) > 0.05);
  assert.ok(layerQuery.ringChordSagitta(50, 71) <= 0.05);

  // 2. Build a 60-floor rotating ring through installEnvironment with child layouts carrying turned frames.
  const stepDeg: number = 360 / count;
  const halfRad: number = (stepDeg / 2) * DEG2RAD;
  const chordLength: number = 2 * radius * sinBinary64(halfRad);
  const apothem: number = radius * cosBinary64(halfRad);
  const rotateZ = prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const deckHalfW: number = chordLength / 2;
  const deckHalfD: number = 2;
  const floorSurface: IAutoMovieSurface = {
    id: "floor",
    kind: "floor",
    height: { kind: "constant", value: 0 },
    polygon: [
      { x: -deckHalfW, y: 0, z: -deckHalfD },
      { x: deckHalfW, y: 0, z: -deckHalfD },
      { x: deckHalfW, y: 0, z: deckHalfD },
      { x: -deckHalfW, y: 0, z: deckHalfD },
    ],
  };

  const issues = new ModelIssues();
  const deckInput: IModelInput = {
    id: "deck",
    family: "model",
    name: "deck",
    stands: false,
    dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [
      {
        id: "slab",
        shape: { type: "box", width: chordLength, height: 0.1, depth: 4 },
        material: "concrete",
      },
    ],
    connections: [],
    joints: [],
    sites: [],
    materials: [],
    images: [],
    fragments: [],
    lines: [],
    physics: { mass: 1, material: "concrete" },
  };
  const deckRecord: IModelRecord = assembleModel(
    deckInput,
    (shape, physical, index) =>
      issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
    issues,
  );
  const deckPub = { key: "deck-pub", model: deckRecord.model } as IAutoMovieModelPublication;
  const modelService = {
    [ENVIRONMENT_MODEL]: () => ({ success: true as const, value: deckPub }),
    [LENT_PRODUCT]: (_pub: unknown, demand: { type: string }) => {
      switch (demand.type) {
        case "scene": return { success: true as const, value: deckRecord.scene };
        case "fixedParts": return { success: true as const, value: ["slab"] };
        case "joints": return { success: true as const, value: [] };
        case "statedRig": return { success: true as const, value: null };
        case "solids": return { success: true as const, value: deckRecord.solids };
        default: throw new Error(`Unexpected demand ${demand.type}`);
      }
    },
  } as unknown as IAutoMovieCompilerModel;

  const DECK_REF = { type: "reference", target: "model", id: "deck" } as const;
  const frames: IAutoMovieRigidTransform[] = [];
  const childLayouts: {
    readonly path: readonly string[];
    readonly layout: IAutoMovieEnvironmentDeclaration & { readonly frame: IAutoMovieRigidTransform };
  }[] = [];
  for (let i: number = 0; i < count; ++i) {
    const thetaDeg: number = i * stepDeg;
    const thetaRad: number = thetaDeg * DEG2RAD;
    const frame: IAutoMovieRigidTransform = {
      position: {
        x: apothem * sinBinary64(thetaRad),
        y: -apothem * cosBinary64(thetaRad),
        z: 0,
      },
      rotation: rotateZ(thetaDeg),
    };
    frames.push(frame);
    childLayouts.push({
      path: [`seg_${i}`],
      layout: {
        type: "environment",
        id: `seg_${i}`,
        frame,
        entries: [{
          type: "place",
          id: "deck",
          content: {
            type: "object",
            model: DECK_REF,
            space: {
              id: "floor",
              surfaces: [floorSurface],
              walkable: ["floor"],
            },
          },
        }],
      },
    });
  }

  const ringSpace: IAutoMoviePartSpace = { type: "space", id: "ring-space", places: [] };
  const patchReadsBySpace: Map<string, number> = new Map();
  const captured: { state: IEnvironmentState | null } = { state: null };
  const kept: Map<string, unknown> = new Map();
  const makeContext = (local?: IAutoMovieEnvironmentDeclaration) => ({
    digest: digestTestContent,
    member: (target: string, id: string) => {
      if (target === "model" && id === "deck") return { id: "deck" };
      if (target === "environment" && local && id === local.id) {
        return {
          id: local.id,
          field: (name: string) =>
            name === "entries" ? { value: local.entries } : undefined,
        };
      }
      if (target === "environment" && id === "ring") {
        return {
          id: "ring",
          field: (name: string) =>
            name === "entries" ? { value: [] }
              : name === "space" ? { value: ringSpace }
                : undefined,
        };
      }
      return undefined;
    },
  });
  type Definition = { name: string; key?: (input: unknown) => unknown; execute: (ctx: unknown, asked: { input: unknown }) => { value: unknown } };
  const registry = {
    register: (definition: Definition) => (ctx: unknown, asked: { input: unknown }) => {
      const key = definition.name === "environment.source"
        ? undefined
        : definition.key
          ? definition.name + String(definition.key(asked.input))
          : undefined;
      if (key !== undefined && kept.has(key)) return kept.get(key);
      const answer = definition.execute(ctx, asked);
      let result = answer;
      if (definition.name === "environment.layout" && answer.value !== null) {
        const raw = answer.value as IEnvironmentState;
        const watchedPatches = raw.patches.map((patch) => {
          const rawBoundary = patch.support.boundary;
          const sid: string = patch.support.spaceId;
          return {
            ...patch,
            support: Object.defineProperty({ ...patch.support }, "boundary", {
              enumerable: true,
              get: () => {
                patchReadsBySpace.set(sid, (patchReadsBySpace.get(sid) ?? 0) + 1);
                return rawBoundary;
              },
            }),
          };
        });
        captured.state = { ...raw, patches: watchedPatches };
        result = { ...answer, value: captured.state };
      }
      if (key !== undefined) kept.set(key, result);
      return result;
    },
  } as unknown as IAutoMovieCompilerRegistry;

  const makeRequest = (local?: IAutoMovieEnvironmentDeclaration): IAutoMovieCompilerRequest => {
    const ctx = makeContext(local);
    return {
      model: modelService,
      run: (_site: unknown, ask: (c: unknown) => unknown) => ask(ctx),
      with: (decl: IAutoMovieEnvironmentDeclaration) => makeRequest(decl),
    } as unknown as IAutoMovieCompilerRequest;
  };
  const resolveSpace = () => ({
    success: true as const,
    value: {
      id: "ring-space",
      occurrences: [],
      openings: [],
      openingsByPath: {},
      layouts: childLayouts,
      staticParts: [],
      replacedPaths: [],
    },
  });

  const env = installEnvironment(registry, resolveSpace)(makeRequest());
  const compiled = env.compile("ring");
  assert.ok(compiled.success, JSON.stringify(compiled.success ? null : compiled.errors));
  assert.equal(compiled.value.spaces.length, count);
  assert.equal(compiled.value.spaces[0]!.frame, undefined);
  assert.ok(compiled.value.spaces[15]!.frame !== undefined);
  assert.ok(compiled.value.spaces[30]!.frame !== undefined);

  // Midpoint lies at exact sagitta 0.0411 m inside the R = 30 m arc.
  const midDist: number = hypotBinary64(
    frames[15]!.position.x,
    frames[15]!.position.y,
    frames[15]!.position.z,
  );
  assert.ok(Math.abs((radius - midDist) - sagitta60) < 1e-12);

  // 3. Query ground & walkable on 90 deg wall (seg_15) and 180 deg ceiling (seg_30) via installEnvironment.
  const wallSpaceId: string = "ring/seg_15/deck/floor";
  const ceilSpaceId: string = "ring/seg_30/deck/floor";
  const wallFrame = frames[15]!;
  const ceilFrame = frames[30]!;
  const wallCenter = preparePoint(wallFrame)({ x: 0, y: 0, z: 0 });
  const ceilCenter = preparePoint(ceilFrame)({ x: 0, y: 0, z: 0 });

  patchReadsBySpace.clear();
  const wallOffset = preparePoint(wallFrame)({ x: chordLength / 4, y: 0, z: 0 });
  const wallOutside = preparePoint(wallFrame)({ x: chordLength, y: 0, z: 0 });
  const wallGround = env.ground({
    environment: compiled.value,
    spaceId: wallSpaceId,
    x: wallOffset.x,
    z: wallOffset.z,
    below: wallOffset.y,
  });
  // A vertical wall has no world Y height over XZ. It bears a walker along its own up.
  assert.ok(wallGround.success && wallGround.value === null);
  const ringState = captured.state;
  assert.ok(ringState !== null);
  const layerGround = layerQuery.prepareGround(ringState);
  const hit = layerGround({ spaceId: wallSpaceId, position: wallOffset });
  assert.ok(hit !== null);
  assert.ok(Math.abs(hit.height) < 1e-12 && Math.abs(hit.slope) < 1e-12);
  assert.ok(Math.abs(hit.position.y - wallOffset.y) < 1e-12);

  // A point on the same world (x, z) vertical line but outside the wall segment along world Y must miss.
  const wallMiss = env.ground({
    environment: compiled.value,
    spaceId: wallSpaceId,
    x: wallOutside.x,
    z: wallOutside.z,
    below: wallOutside.y,
  });
  assert.ok(wallMiss.success && wallMiss.value === null, "Expected miss outside 90 deg wall along local X");
  assert.equal(layerGround({ spaceId: wallSpaceId, position: wallOutside }), null);

  const ceilGround = env.ground({
    environment: compiled.value,
    spaceId: ceilSpaceId,
    x: ceilCenter.x,
    z: ceilCenter.z,
    below: ceilCenter.y,
  });
  assert.ok(ceilGround.success && ceilGround.value !== null, "Expected ground hit on 180 deg ceiling");
  assert.ok(Math.abs(ceilGround.value.height - ceilCenter.y) < 1e-12);
  const ceiling = layerGround({ spaceId: ceilSpaceId, position: ceilCenter });
  assert.ok(ceiling !== null && Math.abs(ceiling.height) < 1e-12);

  const wallWalkable = env.walkable({
    environment: compiled.value,
    spaceId: wallSpaceId,
    agent: { radius: 0.3, height: 1.8 },
  });
  assert.ok(wallWalkable.success, JSON.stringify(wallWalkable.success ? null : wallWalkable.errors));
  assert.equal(wallWalkable.value.regions.length, 1);
  assert.ok(wallWalkable.value.regions[0]!.boundary.every((pt) => Math.abs(pt.x - wallCenter.x) < 1e-9));

  // Work proof: the 58 unvisited ring layers caused ZERO patch boundary reads!
  assert.deepEqual([...patchReadsBySpace.keys()].sort(), [ceilSpaceId, wallSpaceId].sort());
  assert.equal(patchReadsBySpace.size, 2);

  // 4. Turned-layer route on 90 deg wall + gravity slope finding + 60-floor closed loop turns = 360 deg.
  const walker: IAutoMovieRoutePlan.IBody = {
    shapes: [{
      id: "body",
      kind: "capsule",
      material: "body",
      radius: 0.25,
      halfLength: 0.6,
      transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
    contacts: [{ x: 0, z: 0 }],
    turning: { radius: 0, courses: [0] },
    slope: 0.4,
    step: 0.2,
    gap: 0.2,
  };
  const wallStart = preparePoint(wallFrame)({ x: -chordLength / 4, y: 0, z: 0 });
  const wallGoal = preparePoint(wallFrame)({ x: chordLength / 4, y: 0, z: 0 });
  const wallPlan = layerQuery.planTurnedRoute({
    state: ringState,
    spaceId: wallSpaceId,
    from: { position: wallStart },
    to: { position: wallGoal },
    body: walker,
    spacing: 0.4,
    most: 64,
    gravity: { x: 0, y: -9.81, z: 0 },
    digest: digestTestContent,
  });
  assert.equal(wallPlan.result.success, true);
  assert.ok(wallPlan.result.value.pieces.length >= 1);
  const endPlace = wallPlan.result.value.pieces.at(-1)!.to;
  assert.ok(Math.abs(endPlace.position.x - wallGoal.x) < 1e-6);
  assert.ok(Math.abs(endPlace.position.y - wallGoal.y) < 1e-6);
  const bodyUp = rotateVector(endPlace.rotation, { x: 0, y: 1, z: 0 });
  assert.ok(Math.abs(bodyUp.x - (-1)) < 1e-9 && Math.abs(bodyUp.y) < 1e-9);
  assert.ok(wallPlan.gravityFinding !== null && wallPlan.gravityFinding.kind === "gravity-slope");
  assert.ok(Math.abs(wallPlan.gravityFinding.angleDeg - 90) < 1e-9);
  assert.equal(layerQuery.checkGravitySlope(wallPlan.layerUp, { x: 9.81, y: 0, z: 0 }, walker.slope), null);

  // Connect all 60 ring segments into a closed loop and verify turns add up to 360 deg and compose to identity.
  const portals: IAutoMovieEnvironmentRouteGraph.IPortal[] = [];
  for (let i: number = 0; i < count; ++i) {
    const sid: string = `ring/seg_${i}/deck/floor`;
    const toWorld = preparePoint(frames[i]!);
    const enter: IAutoMovieEnvironmentRouteGraph.IPortal = {
      id: `${sid}/enter`,
      spaceId: sid,
      kind: "landing",
      frame: { position: toWorld({ x: -deckHalfW, y: 0, z: 0 }), rotation: frames[i]!.rotation },
      width: 3,
      height: 3,
    };
    const exit: IAutoMovieEnvironmentRouteGraph.IPortal = {
      id: `${sid}/exit`,
      spaceId: sid,
      kind: "landing",
      frame: { position: toWorld({ x: deckHalfW, y: 0, z: 0 }), rotation: frames[i]!.rotation },
      width: 3,
      height: 3,
    };
    portals.push(enter, exit);
    ringState.portals.push(enter, exit);
  }
  for (let i: number = 0; i < count; ++i) {
    const next: number = (i + 1) % count;
    const fromPortal = portals[2 * i + 1]!;
    const toPortal = portals[2 * next]!;
    routeLink(
      ringState,
      `ring/seam/${i}`,
      fromPortal,
      toPortal,
      [{
        kind: "level",
        points: [fromPortal.frame.position, toPortal.frame.position],
        spaceId: fromPortal.spaceId,
        surfaceId: null,
        width: 3,
        height: 3,
        availableStart: null,
      }],
      "both",
      null,
      isUprightFrame.upTurn(frames[i]!, frames[next]!),
    );
  }
  const forwardSeams = ringState.links.filter(
    (link) => link.connectorId.startsWith("ring/seam/") && link.from.endsWith("/exit"),
  );
  assert.equal(forwardSeams.length, count);
  let totalTurnDeg: number = 0;
  let composedTurn: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  for (const seam of forwardSeams) {
    assert.ok(seam.upTurn !== undefined);
    totalTurnDeg += isUprightFrame.angleDeg(seam.upTurn);
    composedTurn = multiply(seam.upTurn, composedTurn);
  }
  assert.ok(Math.abs(totalTurnDeg - 360) < 1e-9);
  const returnedUp = rotateVector(composedTurn, { x: 0, y: 1, z: 0 });
  assert.ok(Math.abs(returnedUp.x) < 1e-12 && Math.abs(returnedUp.y - 1) < 1e-12 && Math.abs(returnedUp.z) < 1e-12);
  const loopGraph: IAutoMovieEnvironmentRouteGraph = { portals: ringState.portals, links: forwardSeams };
  const halfA = planLinkRoute({ graph: loopGraph, from: "ring/seg_0/deck/floor/exit", to: "ring/seg_30/deck/floor/enter", body: walker });
  const halfB = planLinkRoute({ graph: loopGraph, from: "ring/seg_30/deck/floor/exit", to: "ring/seg_0/deck/floor/enter", body: walker });
  assert.ok(halfA.success && halfB.success);
  assert.equal(halfA.value.pieces.length + halfB.value.pieces.length, count);

  // 5. Upright baseline (seg_0) has no frame and stays bit-for-bit equal.
  const bottomCenter = preparePoint(frames[0]!)({ x: 0, y: 0, z: 0 });
  const uprightGround = env.ground({
    environment: compiled.value,
    spaceId: "ring/seg_0/deck/floor",
    x: bottomCenter.x,
    z: bottomCenter.z,
  });
  assert.ok(uprightGround.success && uprightGround.value !== null);
  assert.ok(Math.abs(uprightGround.value.height - bottomCenter.y) < 1e-12);
});

test("evaluates declared sights through installEnvironment with state filtering and zero work when absent", () => {
  const mat = { color: "#aaaaaa" };
  const makeEntries = (withScreen: boolean): readonly IAutoMovieEnvironmentEntry[] => [
    {
      type: "place",
      id: "viewer",
      content: { type: "mass", height: 2, finish: mat, outline: { type: "rectangle", x: -0.2, z: -5.2, width: 0.4, depth: 0.4 } },
    },
    {
      type: "place",
      id: "stage",
      content: { type: "mass", height: 2, finish: mat, outline: { type: "rectangle", x: -1, z: 5, width: 2, depth: 0.4 } },
    },
    ...(withScreen
      ? [{
          type: "place" as const,
          id: "screen",
          content: { type: "mass" as const, height: 4, finish: mat, outline: { type: "rectangle" as const, x: -3, z: -0.2, width: 6, depth: 0.4 } },
        }]
      : []),
  ];

  const makeBoxModel = (id: string, opacity: number, capsule: boolean, hull = false) => {
    const model: IAutoMovieModel = {
      id,
      name: id,
      origin: "generated",
      parts: [{
        id: "body",
        name: "body",
        material: "mat",
        geometry: {
          type: "mesh",
          mesh: {
            positions: new Float32Array([-3, 0, -0.2, 3, 4, 0.2, 3, 0, -0.2]),
            normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
            uvs: new Float32Array([0, 0, 1, 1, 1, 0]),
            indices: new Uint16Array([0, 1, 2]),
            skin: null,
          },
        },
        transform: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        attachedBone: null,
      }],
      materials: [{
        id: "mat",
        name: "mat",
        baseColor: { r: 0.7, g: 0.8, b: 0.9, a: 1, hex: "#b3cce6" },
        metallic: 0,
        roughness: 0.1,
        emissive: null,
        opacity,
        baseColorTexture: null,
      }],
      asset: null,
      body: null,
    };
    const pub = {
      key: id,
      model: {
        id,
        name: id,
        origin: "generated" as const,
        material: null,
        surfaces: {},
        substances: {},
      },
    };
    const solid = hull ? {
      id: "body", material: "mat", kind: "hull" as const, transform: {
        position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: [{ x: -1, y: 0, z: -1 }, { x: 1, y: 0, z: -1 }, { x: 0, y: 2, z: -1 }, { x: 0, y: 1, z: 1 }],
    } : capsule
      ? {
          id: "body",
          material: "mat",
          kind: "capsule" as const,
          radius: 0.5,
          halfLength: 2,
          transform: { position: { x: 0, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }
      : {
          id: "body",
          material: "mat",
          kind: "box" as const,
          halfExtents: { x: 3, y: 2, z: 0.2 },
          transform: { position: { x: 0, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        };
    return { model, pub, solid };
  };

  const makeHarness = (props: {
    readonly withScreen: boolean;
    readonly choices?: Readonly<Record<string, string>>;
    readonly sights?: IAutoMovieEnvironmentDeclaration["sights"];
    readonly space?: IAutoMoviePartSpace;
    readonly extraEntries?: readonly IAutoMovieEnvironmentEntry[];
    readonly models?: ReadonlyMap<string, ReturnType<typeof makeBoxModel>>;
    readonly resolvedLayouts?: readonly { readonly path: readonly string[]; readonly layout: IAutoMovieEnvironmentDeclaration }[];
  }) => {
    let curScreen: boolean = props.withScreen;
    let curChoices = props.choices;
    let curSights = props.sights;
    const kept: Map<string, unknown> = new Map();
    const extraDecls = new Map<string, IAutoMovieEnvironmentDeclaration>();
    const captured: { state: IEnvironmentState | null; layoutCalls: number; sightGeometryReads: number } = {
      state: null,
      layoutCalls: 0,
      sightGeometryReads: 0,
    };
    const ctx = {
      digest: digestTestContent,
      member: (target: string, id: string) => {
        if (target === "model" && props.models?.has(id)) return { id };
        if (target === "environment" && extraDecls.has(id)) {
          const d = extraDecls.get(id)!;
          return {
            id: d.id,
            field: (name: string) => {
              if (name === "entries") return { value: d.entries };
              if (name === "choices" && d.choices) return { value: d.choices };
              if (name === "sights" && d.sights) return { value: d.sights };
              if (name === "frame" && d.frame) return { value: d.frame };
              if (name === "space" && d.space) return { value: d.space };
              return undefined;
            },
          };
        }
        return id === "hall"
          ? {
              id: "hall",
              field: (name: string) => {
                if (name === "entries") return { value: [...makeEntries(curScreen), ...(props.extraEntries ?? [])] };
                if (name === "choices" && curChoices) return { value: curChoices };
                if (name === "sights" && curSights) return { value: curSights };
                if (name === "space" && props.space) return { value: props.space };
                return undefined;
              },
            }
          : undefined;
      },
    };
    type Definition = { name: string; key?: (input: unknown) => unknown; execute: (c: unknown, asked: { input: unknown }) => { value: unknown } };
    const registry = {
      register: (definition: Definition) => (_c: unknown, asked: { input: unknown }) => {
        const key = definition.name === "environment.source"
          ? definition.name + digestTestContent(asked.input)
          : definition.key
            ? definition.name + String(definition.key(asked.input))
            : undefined;
        if (key !== undefined && kept.has(key)) return kept.get(key);
        const answer = definition.execute(ctx, asked);
        if (definition.name === "environment.elements" && answer.value !== null) {
          const snap = answer.value as environmentElementResults.ISnapshot;
          const watchedCollisions = snap.state.collisions.map((collision) => {
            const geometry = collision.geometry;
            const watched = { ...collision };
            Object.defineProperty(watched, "geometry", {
              enumerable: true,
              get() {
                ++captured.sightGeometryReads;
                return geometry;
              },
            });
            return watched;
          });
          const watchedState: IEnvironmentState = { ...snap.state, collisions: watchedCollisions };
          const wrapped = { ...answer, value: { ...snap, state: watchedState } };
          if (key !== undefined) kept.set(key, wrapped);
          return wrapped;
        }
        if (definition.name === "environment.layout") {
          ++captured.layoutCalls;
          captured.state = answer.value as IEnvironmentState | null;
        }
        if (key !== undefined) kept.set(key, answer);
        return answer;
      },
    } as unknown as IAutoMovieCompilerRegistry;
    const resolveSpace = (_c: unknown, asked: { readonly space: IAutoMoviePartSpace }) => ({
      success: true as const,
      value: {
        id: asked.space.id,
        occurrences: [],
        openings: [],
        openingsByPath: {},
        layouts: asked.space.id === props.space?.id ? (props.resolvedLayouts ?? []) : [],
        staticParts: [],
        replacedPaths: [],
      },
    });
    const modelService = {
      [ENVIRONMENT_MODEL]: (sel: { readonly id: string }) => {
        const found = props.models?.get(sel.id);
        return found ? { success: true as const, value: found.pub } : { success: false as const, value: null, errors: [] };
      },
      [LENT_PRODUCT]: (pub: { readonly key: string }, kind: { readonly type: string }) => {
        const found = props.models?.get(pub.key)!;
        if (kind.type === "scene") return { success: true as const, value: found.model };
        if (kind.type === "fixedParts") return { success: true as const, value: ["body"] };
        if (kind.type === "joints") return { success: true as const, value: [] };
        if (kind.type === "statedRig") return { success: true as const, value: null };
        if (kind.type === "solids") return { success: true as const, value: { body: [found.solid] } };
        return { success: true as const, value: null };
      },
    };
    const makeReq = (): IAutoMovieCompilerRequest => ({
      model: modelService,
      run: (_s: unknown, ask: (c: unknown) => unknown) => ask(ctx),
      with: (decl: IAutoMovieEnvironmentDeclaration) => {
        extraDecls.set(decl.id, decl);
        return makeReq();
      },
    }) as unknown as IAutoMovieCompilerRequest;
    return {
      captured,
      env: installEnvironment(registry, props.space ? resolveSpace : undefined)(makeReq()),
      update(next: { withScreen?: boolean; choices?: Readonly<Record<string, string>>; sights?: IAutoMovieEnvironmentDeclaration["sights"] }) {
        if (next.withScreen !== undefined) curScreen = next.withScreen;
        if (next.choices !== undefined) curChoices = next.choices;
        if (next.sights !== undefined) curSights = next.sights;
        for (const k of kept.keys()) if (k.startsWith("environment.source")) kept.delete(k);
      },
    };
  };

  // 1. Zero sight work when no sights are declared: instrument individual `collision.geometry`
  //    element getters on `state.collisions` after `environment.elements` (shallow `{ ...state }`
  //    never iterates elements or reads `collision.geometry`; only `evaluateDeclaredSights` does).
  const zeroWorkModel = makeBoxModel("zero-work-box", 1, false);
  const noSights = makeHarness({
    withScreen: false,
    extraEntries: [{
      type: "place",
      id: "panel",
      content: { type: "object", model: { type: "reference", target: "model", id: "zero-work-box" } },
    }],
    models: new Map([["zero-work-box", zeroWorkModel]]),
  });
  const cleanRes = noSights.env.compile("hall");
  assert.ok(cleanRes.success);
  assert.equal(noSights.captured.state?.sights, undefined);
  assert.deepEqual(noSights.env.sights(cleanRes.value).value, []);
  assert.deepEqual(noSights.env.sights("hall").value, []);
  assert.equal(noSights.captured.sightGeometryReads, 0, "No-sights compile must read zero sight collision geometries");

  // Positive control on the same model proves actual sight traversal reads collision geometries and evaluates `probeSight`.
  const positiveControl = makeHarness({
    withScreen: false,
    extraEntries: [{
      type: "place",
      id: "panel",
      content: { type: "object", model: { type: "reference", target: "model", id: "zero-work-box" } },
    }],
    models: new Map([["zero-work-box", zeroWorkModel]]),
    sights: [{ id: "probeSight", from: ["viewer"], to: ["stage"], bound: "at-least", share: 0.5 }],
  });
  const posRes = positiveControl.env.compile("hall");
  assert.equal(posRes.success, false);
  assert.equal(positiveControl.captured.state?.sights?.length, 1);
  assert.equal(positiveControl.captured.state?.sights?.[0]?.id, "probeSight");
  assert.equal(positiveControl.captured.state?.sights?.[0]?.verdict, "broken");
  assert.ok(positiveControl.captured.sightGeometryReads > 0, "Positive demanded sight must traverse collision geometries");

  // 2. Missing choices (`choices: undefined`) skips a state-only sight demand rather than evaluating it.
  const stateOnly = makeHarness({
    withScreen: true,
    sights: [{ id: "nightOnly", from: ["viewer"], to: ["stage"], bound: "at-least", share: 0.8, states: [{ time: "night" }] }],
  });
  const skippedNoChoices = stateOnly.env.compile("hall");
  assert.ok(skippedNoChoices.success, JSON.stringify(skippedNoChoices.success ? null : skippedNoChoices.errors));
  assert.equal(stateOnly.captured.state?.sights, undefined);
  assert.deepEqual(stateOnly.env.sights(skippedNoChoices.value).value, []);

  const point = (z: number) => ({ position: { x: -13, y: 1, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  const marks: IAutoMovieEnvironmentEntry = {
    type: "place", id: "marks", place: { offset: { x: 25, y: 0, z: 0 } },
    content: { type: "object", model: { type: "reference", target: "model", id: "marks" },
      anchors: { eye: point(-4), target: point(4) } },
  };
  const demand = { id: "look/across", from: ["marks", "eye"], to: ["marks", "target"],
    bound: "at-least", share: 0 } as const;
  const models = new Map([["marks", makeBoxModel("marks", 1, false)], ["hull", makeBoxModel("hull", 1, false, true)]]);
  const uncertain = makeHarness({ withScreen: false, sights: [demand], models, extraEntries: [marks,
    { type: "place", id: "unknown", place: { offset: { x: 12, y: 0, z: 0 } },
      content: { type: "object", model: { type: "reference", target: "model", id: "hull" } } },
  ] }).env.sights("hall");
  assert.ok(uncertain.success);
  assert.deepEqual(uncertain.value[0]!.path, ["look/across"]);
  assert.equal(uncertain.value[0]!.verdict, "met");
  assert.equal(uncertain.value[0]!.proven, false);
  assert.deepEqual(uncertain.value[0]!.bounds, { min: 0, max: 1 });
  const ridge = (height: number): IAutoMovieEnvironmentEntry => ({
    type: "place", id: "ridge", place: { offset: { x: 10, y: 0, z: -5 } },
    content: { type: "terrain", width: 4, depth: 10, finish: mat, tolerance: 0.02,
      relief: { type: "shaped", grid: { minX: 0, maxX: 4, minZ: 0, maxZ: 10,
        cols: 2, rows: 3, heights: [0, 0, height, height, 0, 0] } } },
  });
  const ridgeEntries = [marks, ridge(3)];
  const hill = makeHarness({ withScreen: false, models, sights: [demand], extraEntries: ridgeEntries });
  const high = hill.env.compile("hall");
  assert.ok(high.success, JSON.stringify(high.success ? [] : high.errors));
  const original = hill.env.sights(high.value);
  assert.ok(original.success);
  assert.equal(original.value[0]!.primaryBlocker, "ridge");
  for (const height of [0.5, 3]) {
    ridgeEntries[1] = ridge(height);
    hill.update({});
    const answers = hill.env.sights("hall");
    assert.ok(answers.success);
    assert.equal(answers.value[0]!.share, height < 1 ? 1 : 0);
    assert.deepEqual(hill.env.sights(high.value), original);
  }

  // 3. Ordered sights with active state filtering, met-answer visibility retention and location preservation.
  const sightLoc = { file: "hall.ts", line: 42, column: 3 } as const;
  const sights: NonNullable<IAutoMovieEnvironmentDeclaration["sights"]> = [
    { id: "viewStage", from: ["viewer"], to: ["stage"], bound: "at-least", share: 0.8, location: sightLoc },
    { id: "nightHidden", from: ["viewer"], to: ["stage"], bound: "at-most", share: 0.05, states: [{ time: "night" }] },
  ];
  const blocked = makeHarness({ withScreen: true, choices: { time: "day" }, sights });
  const dayBlocked = blocked.env.compile("hall");
  assert.equal(dayBlocked.success, false);
  // Compiled environment remains drawable beside its sight finding.
  assert.ok(dayBlocked.value !== null && dayBlocked.value.placements.length === 3);
  assert.equal(dayBlocked.errors.length, 1);
  const broken = dayBlocked.errors[0]!;
  const named = blocked.env.sights("hall");
  const retained = blocked.env.sights(dayBlocked.value);
  assert.ok(!named.success && retained.success);
  assert.deepEqual(named.errors, dayBlocked.errors);
  assert.deepEqual(named.value, retained.value);
  assert.deepEqual(retained.value[0]!.path, ["viewStage"]);
  assert.deepEqual(retained.value[0]!.bounds, { min: 0, max: 0 });
  assert.equal(retained.value[0]!.proven, true);
  assert.match(retained.value[0]!.primaryBlocker!, /screen/);
  assert.deepEqual(broken.segments, ["sights", 0]);
  assert.match(broken.reason, /viewStage/);
  assert.match(broken.reason, /broken/);
  assert.match(broken.reason, /screen\/facade/);
  assert.deepEqual(broken.value, [0, 0, 0]);

  // 4. Removing the screen makes `viewStage` met under `day` and retains the met answer on `state.sights`.
  blocked.update({ withScreen: false });
  const dayClear = blocked.env.compile("hall");
  assert.ok(dayClear.success, JSON.stringify(dayClear.success ? null : dayClear.errors));
  assert.equal(blocked.captured.state?.sights?.length, 1);
  assert.equal(blocked.captured.state?.sights?.[0]?.id, "viewStage");
  assert.equal(blocked.captured.state?.sights?.[0]?.verdict, "met");
  assert.equal(blocked.captured.state?.sights?.[0]?.share, 1);
  assert.equal(blocked.env.sights(dayClear.value).value?.[0]?.share, 1);
  assert.deepEqual(blocked.env.sights(dayBlocked.value), retained);
  assert.deepEqual(blocked.captured.state?.sights?.[0]?.bounds, { min: 1, max: 1 });
  assert.equal(blocked.captured.state?.sights?.[0]?.primaryBlocker, null);

  // 5. Switching active state to `night` evaluates `nightHidden` and reports it broken (share 1 > 0.05).
  blocked.update({ choices: { time: "night" } });
  const nightExposed = blocked.env.compile("hall");
  assert.equal(nightExposed.success, false);
  assert.equal(nightExposed.errors.length, 1);
  assert.deepEqual(nightExposed.errors[0]!.segments, ["sights", 1]);
  assert.match(nightExposed.errors[0]!.reason, /nightHidden/);

  // 6. Transparent surface (opacity < 1) between viewer and stage is skipped and does not block sight.
  const glassPane = makeBoxModel("glass-pane", 0.25, false);
  const transparentHarness = makeHarness({
    withScreen: false,
    extraEntries: [{
      type: "place",
      id: "window",
      content: { type: "object", model: { type: "reference", target: "model", id: "glass-pane" } },
    }],
    models: new Map([["glass-pane", glassPane]]),
    sights: [{ id: "throughGlass", from: ["viewer"], to: ["stage"], bound: "at-least", share: 0.8 }],
  });
  const throughGlass = transparentHarness.env.compile("hall");
  assert.ok(throughGlass.success, JSON.stringify(throughGlass.success ? null : throughGlass.errors));

  // 7. Unsupported opaque shape (capsule) overlapping the sight volume preserves conservative uncertainty
  //    ("undecided", bounds [0, 1]) rather than falsely proving hidden at empty AABB corners.
  const capsulePillar = makeBoxModel("capsule-pillar", 1, true);
  const capsuleHarness = makeHarness({
    withScreen: false,
    extraEntries: [{
      type: "place",
      id: "column",
      content: { type: "object", model: { type: "reference", target: "model", id: "capsule-pillar" } },
    }],
    models: new Map([["capsule-pillar", capsulePillar]]),
    sights: [
      { id: "mustHide", from: ["viewer"], to: ["stage"], bound: "at-most", share: 0.05 },
      { id: "mustSee", from: ["viewer"], to: ["stage"], bound: "at-least", share: 0.8 },
    ],
  });
  const capsuleRes = capsuleHarness.env.compile("hall");
  assert.equal(capsuleRes.success, false);
  assert.equal(capsuleRes.errors.length, 2);
  for (const err of capsuleRes.errors) {
    assert.match(err.reason, /undecided/);
    assert.deepEqual(err.value, [1, 0, 1]);
  }

  // 8. Real building openings (`closed-opaque` vs `closed-transparent` vs `open` void) and two unrelated
  //    buildings reusing identical local room/level IDs (`ground/a`, `ground/b`) without cross-layer collision.
  const makeDoorModel = (id: string, opacity: number) => {
    const m = makeBoxModel(id, opacity, false);
    const doorSolid = {
      id: "body",
      material: "mat",
      kind: "box" as const,
      halfExtents: { x: 0.5, y: 1.0, z: 0.05 },
      transform: { position: { x: 0, y: 1.0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const doorModel: IAutoMovieModel = {
      ...m.model,
      parts: [{
        ...m.model.parts[0]!,
        geometry: {
          type: "mesh",
          mesh: {
            positions: new Float32Array([-0.5, 0, -0.05, 0.5, 2, 0.05, 0.5, 0, -0.05]),
            normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
            uvs: new Float32Array([0, 0, 1, 1, 1, 0]),
            indices: new Uint16Array([0, 1, 2]),
            skin: null,
          },
        },
      }],
    };
    return { ...m, model: doorModel, solid: doorSolid };
  };
  const opaqueDoor = makeDoorModel("opaque-door", 1);
  const glassDoor = makeDoorModel("glass-door", 0.2);
  const twoRoomBuilding = (
    id: string,
    offsetX: number,
    fill:
      | { readonly type: "void"; readonly width: number; readonly height: number }
      | { readonly type: "model"; readonly model: { readonly type: "reference"; readonly target: "model"; readonly id: string } },
  ): IAutoMovieEnvironmentEntry => ({
    type: "place",
    id,
    place: { offset: { x: offsetX, y: 0, z: 0 } },
    content: {
      type: "building",
      wallThickness: 0.2,
      slabThickness: 0.2,
      finish: mat,
      levels: [{
        id: "ground",
        height: 2.8,
        rooms: [
          { id: "a", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
          { id: "b", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
        ],
        openings: [{
          id: "portal",
          kind: "door",
          wall: { from: "a", to: "b" },
          fill,
        }],
      }],
    },
  });
  const targetInRoomB = (id: string, offsetX: number): IAutoMovieEnvironmentEntry => ({
    type: "place",
    id,
    content: {
      type: "mass",
      height: 1.4,
      finish: mat,
      outline: { type: "rectangle", x: offsetX + 6.4, z: 1.7, width: 0.4, depth: 0.6 },
    },
  });
  const buildingHarness = makeHarness({
    withScreen: false,
    extraEntries: [
      twoRoomBuilding("bldgShut", 20, { type: "model", model: { type: "reference", target: "model", id: "opaque-door" } }),
      targetInRoomB("targetShut", 20),
      twoRoomBuilding("bldgGlass", 40, { type: "model", model: { type: "reference", target: "model", id: "glass-door" } }),
      targetInRoomB("targetGlass", 40),
      twoRoomBuilding("bldgOpen", 60, { type: "void", width: 1.0, height: 2.0 }),
      targetInRoomB("targetOpen", 60),
    ],
    models: new Map([["opaque-door", opaqueDoor], ["glass-door", glassDoor]]),
    sights: [
      { id: "shutBlocked", from: ["bldgShut", "ground", "a"], to: ["targetShut"], bound: "at-least", share: 0.8 },
      { id: "glassClear", from: ["bldgGlass", "ground", "a"], to: ["targetGlass"], bound: "at-least", share: 0.8 },
      { id: "openClear", from: ["bldgOpen", "ground", "a"], to: ["targetOpen"], bound: "at-least", share: 0.8 },
    ],
  });
  const buildingRes = buildingHarness.env.compile("hall");
  assert.equal(buildingRes.success, false);
  // Only `shutBlocked` breaks (closed-opaque opening blocks portal reach cleanly); both `glassClear` and `openClear` pass!
  assert.equal(buildingRes.errors.length, 1, JSON.stringify(buildingRes.errors));
  assert.deepEqual(buildingRes.errors[0]!.segments, ["sights", 0]);
  assert.match(buildingRes.errors[0]!.reason, /shutBlocked/);
  assert.match(buildingRes.errors[0]!.reason, /ground\/portal/);
  assert.deepEqual(buildingRes.errors[0]!.value, [0, 0, 0]);
  assert.equal(buildingHarness.captured.state?.sights?.length, 3);
  assert.equal(buildingHarness.captured.state?.sights?.[0]?.verdict, "broken");
  assert.equal(buildingHarness.captured.state?.sights?.[1]?.verdict, "met");
  assert.equal(buildingHarness.captured.state?.sights?.[2]?.verdict, "met");
  assert.deepEqual(buildingHarness.env.sights(buildingRes.value!).value?.map(({ id, verdict }) => [id, verdict]),
    [["shutBlocked", "broken"], ["glassClear", "met"], ["openClear", "met"]]);

  // 9. Part-space declared sights (`space.sights`), child-space layout sights AND child layout-only
  //    `layout.space.sights` with local choices all evaluate through the same production query.
  const childLayout: IAutoMovieEnvironmentDeclaration = {
    type: "environment",
    id: "wing-layout",
    choices: { mode: "show" },
    entries: [
      { type: "place", id: "eye", content: { type: "mass", height: 2, finish: mat, outline: { type: "rectangle", x: 10, z: -5, width: 0.4, depth: 0.4 } } },
      { type: "place", id: "target", content: { type: "mass", height: 2, finish: mat, outline: { type: "rectangle", x: 9.5, z: 5, width: 1.4, depth: 0.4 } } },
      { type: "place", id: "baffle", content: { type: "mass", height: 4, finish: mat, outline: { type: "rectangle", x: 7, z: -0.2, width: 6, depth: 0.4 } } },
    ],
    sights: [{ id: "wingView", from: ["eye"], to: ["target"], bound: "at-least", share: 0.8 }],
    space: {
      type: "space",
      id: "wing-inner",
      places: [],
      sights: [
        { id: "wingInnerView", from: ["eye"], to: ["target"], bound: "at-least", share: 0.8, states: [{ mode: "show" }] },
        { id: "wingInnerSkipped", from: ["eye"], to: ["target"], bound: "at-least", share: 0.8, states: [{ mode: "hide" }] },
      ],
    },
  };
  const spaceSightHarness = makeHarness({
    withScreen: true,
    space: {
      type: "space",
      id: "auditorium",
      places: [],
      sights: [{ id: "spaceView", from: ["viewer"], to: ["stage"], bound: "at-least", share: 0.8 }],
      children: [{
        name: "wing",
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        space: { type: "space", id: "wing", places: [], layout: childLayout },
      }],
    },
    resolvedLayouts: [{ path: ["wing"], layout: childLayout }],
  });
  const spaceBlocked = spaceSightHarness.env.compile("hall");
  assert.equal(spaceBlocked.success, false);
  assert.ok(spaceBlocked.value !== null);
  assert.equal(spaceBlocked.errors.length, 3, JSON.stringify(spaceBlocked.errors));
  assert.deepEqual(spaceBlocked.errors[0]!.segments, ["space", "sights", 0]);
  assert.match(spaceBlocked.errors[0]!.reason, /spaceView/);
  assert.match(spaceBlocked.errors[0]!.reason, /screen/);
  // The harness returns relative findings before Compiler joins the public path.
  function layoutSight(
    finding: { readonly segments: readonly (string | number)[] },
    path: readonly string[],
    sourcePath: readonly (string | number)[],
    suffix: readonly (string | number)[],
  ): void {
    assert.ok("via" in finding);
    assert.deepEqual(finding.via, [{ segments: ["space", ...path, "layout"], sourcePath }]);
    assert.deepEqual(finding.segments, suffix);
  }
  const wing = ["space", "children", 0, "space", "layout"];
  layoutSight(spaceBlocked.errors[1]!, ["wing"], wing, ["sights", 0]);
  assert.match(spaceBlocked.errors[1]!.reason, /wingView/);
  assert.match(spaceBlocked.errors[1]!.reason, /baffle/);
  layoutSight(spaceBlocked.errors[2]!, ["wing"], wing, ["space", "sights", 0]);
  assert.match(spaceBlocked.errors[2]!.reason, /wingInnerView/);
  assert.match(spaceBlocked.errors[2]!.reason, /baffle/);

  // 10. Nested child with NO directly declared `sights`, declaring visibility demands ONLY deeper
  //     in its own `layout.space.sights` and a grandchild space/layout (`annex/alcove`).
  const grandchildLayout: IAutoMovieEnvironmentDeclaration = {
    type: "environment",
    id: "alcove-layout",
    entries: [
      { type: "place", id: "peek", content: { type: "mass", height: 2, finish: mat, outline: { type: "rectangle", x: 30, z: -5, width: 0.4, depth: 0.4 } } },
      { type: "place", id: "statue", content: { type: "mass", height: 2, finish: mat, outline: { type: "rectangle", x: 29.5, z: 5, width: 1.4, depth: 0.4 } } },
      { type: "place", id: "curtain", content: { type: "mass", height: 4, finish: mat, outline: { type: "rectangle", x: 27, z: -0.2, width: 6, depth: 0.4 } } },
    ],
    sights: [{ id: "alcoveView", from: ["peek"], to: ["statue"], bound: "at-least", share: 0.8 }],
  };
  const spaceOnlyChildLayout: IAutoMovieEnvironmentDeclaration = {
    type: "environment",
    id: "annex-layout",
    choices: { mood: "open" },
    entries: [
      { type: "place", id: "deskEye", content: { type: "mass", height: 2, finish: mat, outline: { type: "rectangle", x: 20, z: -5, width: 0.4, depth: 0.4 } } },
      { type: "place", id: "board", content: { type: "mass", height: 2, finish: mat, outline: { type: "rectangle", x: 19.5, z: 5, width: 1.4, depth: 0.4 } } },
      { type: "place", id: "divider", content: { type: "mass", height: 4, finish: mat, outline: { type: "rectangle", x: 17, z: -0.2, width: 6, depth: 0.4 } } },
    ],
    // Intentionally NO direct `sights` on `annex-layout`!
    space: {
      type: "space",
      id: "annex-inner",
      places: [],
      sights: [
        { id: "annexSpaceOnly", from: ["deskEye"], to: ["board"], bound: "at-least", share: 0.8, states: [{ mood: "open" }] },
        { id: "annexSkipped", from: ["deskEye"], to: ["board"], bound: "at-least", share: 0.8, states: [{ mood: "shut" }] },
      ],
    },
  };
  const deepOnlyHarness = makeHarness({
    withScreen: false,
    space: {
      type: "space",
      id: "root-no-direct-sights",
      places: [],
      children: [{
        name: "annex",
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        space: {
          type: "space",
          id: "annex",
          places: [],
          layout: spaceOnlyChildLayout,
          children: [{
            name: "alcove",
            frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
            space: {
              type: "space",
              id: "alcove",
              places: [],
              layout: grandchildLayout,
              sights: [{ id: "alcoveSpaceSight", from: ["peek"], to: ["statue"], bound: "at-least", share: 0.8 }],
            },
          }],
        },
      }],
    },
    resolvedLayouts: [
      { path: ["annex"], layout: spaceOnlyChildLayout },
      { path: ["annex", "alcove"], layout: grandchildLayout },
    ],
  });
  const deepOnlyRes = deepOnlyHarness.env.compile("hall");
  assert.equal(deepOnlyRes.success, false);
  assert.ok(deepOnlyRes.value !== null);
  assert.equal(deepOnlyRes.errors.length, 3, JSON.stringify(deepOnlyRes.errors));
  assert.deepEqual(deepOnlyHarness.env.sights(deepOnlyRes.value).value?.map(({ path }) => path), [
    ["annex", "alcove", "alcoveSpaceSight"], ["annex", "annexSpaceOnly"], ["annex", "alcove", "alcoveView"],
  ]);
  assert.deepEqual(deepOnlyRes.errors[0]!.segments, ["space", "children", 0, "space", "children", 0, "space", "sights", 0]);
  assert.match(deepOnlyRes.errors[0]!.reason, /alcoveSpaceSight/);
  assert.match(deepOnlyRes.errors[0]!.reason, /curtain/);
  layoutSight(deepOnlyRes.errors[1]!, ["annex"], ["space", "children", 0, "space", "layout"], ["space", "sights", 0]);
  assert.match(deepOnlyRes.errors[1]!.reason, /annexSpaceOnly/);
  assert.match(deepOnlyRes.errors[1]!.reason, /divider/);
  layoutSight(deepOnlyRes.errors[2]!, ["annex", "alcove"],
    ["space", "children", 0, "space", "children", 0, "space", "layout"], ["sights", 0]);
  assert.match(deepOnlyRes.errors[2]!.reason, /alcoveView/);
  assert.match(deepOnlyRes.errors[2]!.reason, /curtain/);
});

test("reuses untouched environment elements through installEnvironment on move, repaint and undo with fresh parity (#8793)", () => {
  // Mirrors real Compiler `keepBeside` retention: each identity retains only its active version
  // plus one immediate predecessor (older unread versions are released), and tests `equals` directly.
  const makeHarness = (initialEntries: readonly IAutoMovieEnvironmentEntry[]) => {
    let current = initialEntries;
    let elementsEquals: ((a: unknown, b: unknown) => boolean) | undefined;
    // Keyed queries without `identity` retain only the latest entry per query name so reverting
    // past `keepBeside`'s 1-predecessor window genuinely re-executes `environment.elements`.
    const plainCache = new Map<string, { readonly key: string; readonly answer: { readonly value: unknown } }>();
    const unitSlots = new Map<string, {
      active: { readonly key: string; readonly answer: { readonly value: unknown } };
      beside?: { readonly key: string; readonly answer: { readonly value: unknown } };
    }>();
    let elementExecutions = 0;
    let layoutExecutions = 0;
    const states: IEnvironmentState[] = [];
    const snapshots: environmentElementResults.ISnapshot[] = [];
    const ctx = {
      digest: digestTestContent,
      member: (_target: string, id: string) =>
        id === "plaza"
          ? {
              id: "plaza",
              field: (name: string) => (name === "entries" ? { value: current } : undefined),
            }
          : undefined,
    };
    type Definition = {
      name: string;
      key?: (input: unknown) => unknown;
      identity?: (input: unknown) => string;
      equals?: (a: unknown, b: unknown) => boolean;
      execute: (c: unknown, asked: { input: unknown }, before?: unknown) => { readonly value: unknown };
    };
    const registry = {
      register: (definition: Definition) => {
        if (definition.name === "environment.elements") elementsEquals = definition.equals;
        return (_c: unknown, asked: { input: unknown }) => {
          const key = definition.name === "environment.source"
            ? definition.name + digestTestContent(asked.input)
            : definition.key
              ? definition.name + String(definition.key(asked.input))
              : undefined;
          if (definition.identity && key !== undefined) {
            const unit = definition.name + ":" + definition.identity(asked.input);
            const slot = unitSlots.get(unit);
            if (slot?.active.key === key) return slot.active.answer;
            if (slot?.beside?.key === key) {
              // 1-step undo hits `keepBeside` and swaps active <-> beside with 0 runs.
              unitSlots.set(unit, { active: slot.beside, beside: slot.active });
              return slot.beside.answer;
            }
            const before = slot?.active.answer.value ?? undefined;
            const answer = definition.execute(ctx, asked, before);
            if (definition.name === "environment.elements") {
              ++elementExecutions;
              if (answer.value !== null) snapshots.push(answer.value as environmentElementResults.ISnapshot);
            }
            // Retain only active + 1 predecessor (releasing any older version).
            unitSlots.set(unit, {
              active: { key, answer },
              ...(slot ? { beside: slot.active } : {}),
            });
            return answer;
          }
          if (key !== undefined) {
            const hit = plainCache.get(definition.name);
            if (hit?.key === key) return hit.answer;
          }
          const answer = definition.execute(ctx, asked);
          if (definition.name === "environment.layout") {
            ++layoutExecutions;
            if (answer.value !== null) states.push(answer.value as IEnvironmentState);
          }
          if (key !== undefined) plainCache.set(definition.name, { key, answer });
          return answer;
        };
      },
    } as unknown as IAutoMovieCompilerRegistry;
    const req = {
      run: (_s: unknown, ask: (c: unknown) => unknown) => ask(ctx),
    } as unknown as IAutoMovieCompilerRequest;
    return {
      env: installEnvironment(registry)(req),
      get elementExecutions() { return elementExecutions; },
      get layoutExecutions() { return layoutExecutions; },
      get elementsEquals() { return elementsEquals; },
      get states(): readonly IEnvironmentState[] { return states; },
      get snapshots(): readonly environmentElementResults.ISnapshot[] { return snapshots; },
      edit(next: readonly IAutoMovieEnvironmentEntry[]) {
        current = next;
        plainCache.delete("environment.source");
      },
    };
  };

  const makeBlocks = (
    count: number,
    overrides?: Readonly<Record<number, { readonly x?: number; readonly color?: string; readonly height?: number }>>,
    extra: readonly IAutoMovieEnvironmentEntry[] = [],
  ): readonly IAutoMovieEnvironmentEntry[] => [
    ...Array.from({ length: count }, (_, i) => {
      const ov = overrides?.[i];
      return {
        type: "place" as const,
        id: `block-${i}`,
        place: { offset: { x: ov?.x ?? i * 3, y: 0, z: 0 } },
        content: {
          type: "mass" as const,
          height: ov?.height ?? 2,
          finish: { color: ov?.color ?? "#8899aa" },
          outline: { type: "rectangle" as const, x: -0.5, z: -0.5, width: 1, depth: 1 },
        },
      };
    }),
    ...extra,
  ];

  const assertMatchesFresh = (
    actual: ReturnType<ReturnType<typeof makeHarness>["env"]["compile"]>,
    entriesNow: readonly IAutoMovieEnvironmentEntry[],
    env: ReturnType<ReturnType<typeof makeHarness>["env"]["display"]>,
    expectFaults: number = 0,
  ) => {
    const freshFaults: { readonly kind: string; readonly segments: readonly (string | number)[]; readonly reason: string }[] = [];
    const fresh = environmentLayout(
      {
        source: { type: "environment", id: "plaza", entries: entriesNow },
        scope: [],
        models: { next: new Map() },
      },
      digestTestContent,
      (f) => {
        const mapped = environmentFinding("environment.layout", f);
        freshFaults.push({ kind: mapped.kind, segments: mapped.segments, reason: mapped.reason });
      },
    );
    assert.equal(freshFaults.length, expectFaults);
    if (expectFaults === 0) {
      assert.ok(actual.success, JSON.stringify(actual.success ? null : actual.errors));
    } else {
      assert.equal(actual.success, false);
      assert.deepEqual(
        actual.errors.map((e) => ({ kind: e.kind, segments: e.segments, reason: e.reason })),
        freshFaults,
      );
    }
    assert.ok(actual.value !== null);
    assert.deepEqual(actual.value.placements, fresh.layout.placements);
    assert.equal(actual.value.key, fresh.layout.key);
    if (expectFaults === 0) assert.ok(env.success);
    assert.deepEqual(env.value, fresh.drawings);
  };

  // Run at N = 20 and N = 40: cold -> warm -> repaint -> move -> 1-step undo (beside hit)
  // -> return to older released input (incremental recompute from before) all match fresh oracle.
  for (const n of [20, 40] as const) {
    const baseEntries = makeBlocks(n);
    const h = makeHarness(baseEntries);

    // 1. Cold
    const cold = h.env.compile("plaza");
    assertMatchesFresh(cold, baseEntries, h.env.display(cold.value!));
    assert.equal(h.elementExecutions, 1);
    assert.equal(h.snapshots[0]!.counts.elementsLowered, n);

    // 2. Warm (no edit)
    const warm = h.env.compile("plaza");
    assert.ok(warm.success);
    assert.equal(h.elementExecutions, 1);
    assert.deepEqual(warm.value, cold.value);

    // 3. Repaint block-0 only -> 0 geometry re-lowerings, 1 appearance update, `equals` MUST be false.
    const repaintedEntries = makeBlocks(n, { 0: { color: "#cc4422" } });
    h.edit(repaintedEntries);
    const repainted = h.env.compile("plaza");
    assertMatchesFresh(repainted, repaintedEntries, h.env.display(repainted.value!));
    assert.equal(h.elementExecutions, 2);
    assert.equal(h.snapshots[1]!.counts.elementsLowered, 0);
    assert.equal(h.snapshots[1]!.counts.appearancesEvaluated, 1);
    assert.equal(
      h.elementsEquals!(h.snapshots[0], h.snapshots[1]),
      false,
      "environment.elements equals must return false on repaint even when layout.key is unchanged",
    );

    // 4. Move repainted block-0 -> 0 geometry re-lowerings, retains #cc4422 finish, matches fresh.
    const movedEntries = makeBlocks(n, { 0: { color: "#cc4422", x: -4 } });
    h.edit(movedEntries);
    const moved = h.env.compile("plaza");
    assertMatchesFresh(moved, movedEntries, h.env.display(moved.value!));
    assert.equal(h.elementExecutions, 3);
    assert.equal(h.snapshots[2]!.counts.elementsLowered, 0);
    assert.equal(h.snapshots[2]!.counts.framesEvaluated, 1);
    const movedDraws = h.env.display(moved.value!);
    assert.ok(movedDraws.success);
    assert.ok(movedDraws.value[0]!.model.materials[0]!.baseColor.r > 0.5);
    // Untouched entries 1..n-1 keep exact reused drawing/placement references across repaint and move.
    const coldState = h.states[0]!;
    const repaintedState = h.states[1]!;
    const movedState = h.states[2]!;
    for (let i: number = 1; i < n; ++i) {
      assert.strictEqual(repaintedState.drawings[i], coldState.drawings[i], `untouched block-${i} drawing must be reused on repaint`);
      assert.strictEqual(movedState.drawings[i], coldState.drawings[i], `untouched block-${i} drawing must be reused on move`);
      assert.strictEqual(movedState.layout.placements[i], coldState.layout.placements[i], `untouched block-${i} placement must be reused on move`);
    }

    // 5. One-step undo (`moved -> repainted`) hits retained predecessor with 0 `environment.elements` runs.
    h.edit(repaintedEntries);
    const undoneOne = h.env.compile("plaza");
    assertMatchesFresh(undoneOne, repaintedEntries, h.env.display(undoneOne.value!));
    assert.equal(h.elementExecutions, 3);

    // 6. Returning to older released `baseEntries` re-runs `environment.elements` incrementally from `before`
    //    with 0 geometry re-lowerings and exact fresh parity!
    h.edit(baseEntries);
    const returnedOld = h.env.compile("plaza");
    assertMatchesFresh(returnedOld, baseEntries, h.env.display(returnedOld.value!));
    assert.equal(h.elementExecutions, 4);
    assert.equal(h.snapshots[3]!.counts.elementsLowered, 0);
    assert.equal(h.snapshots[3]!.counts.appearancesEvaluated, 1);

    // 7. Actual localized geometry edit on block-0 (`height: 2 -> 3.5`) lowers ONLY 1 element (not N),
    //    reuses all N-1 untouched drawings/placements by reference, and matches fresh oracle; repeating
    //    the identical geometry edit hits cache with 0 extra element runs!
    const resizedEntries = makeBlocks(n, { 0: { height: 3.5 } });
    h.edit(resizedEntries);
    const resized = h.env.compile("plaza");
    assertMatchesFresh(resized, resizedEntries, h.env.display(resized.value!));
    assert.equal(h.elementExecutions, 5);
    assert.equal(h.snapshots[4]!.counts.elementsLowered, 1, `only block-0 should re-lower at N=${n}`);
    assert.equal(resized.value!.placements[0]!.bounds!.max.y, 3.5);
    const resizedState = h.states[h.states.length - 1]!;
    for (let i: number = 1; i < n; ++i) {
      assert.strictEqual(resizedState.drawings[i], coldState.drawings[i], `untouched block-${i} drawing must be reused on localized geometry edit`);
      assert.strictEqual(resizedState.layout.placements[i], coldState.layout.placements[i], `untouched block-${i} placement must be reused on localized geometry edit`);
    }
    const resizedRepeat = h.env.compile("plaza");
    assert.ok(resizedRepeat.success);
    assert.equal(h.elementExecutions, 5, "repeat compile after geometry edit must perform 0 element runs");
  }

  // 8. Ordered findings parity on an environment containing a faulty entry across cold -> repaint -> move -> undo.
  const faultyEntry: IAutoMovieEnvironmentEntry = {
    type: "place",
    id: "orphan",
    place: { on: ["no-such-anchor"], offset: { x: 1, y: 0, z: 0 } },
    content: {
      type: "mass",
      height: 1,
      finish: { color: "#446688" },
      outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
    },
  };
  const faultyBase = makeBlocks(4, undefined, [faultyEntry]);
  const fh = makeHarness(faultyBase);
  const fCold = fh.env.compile("plaza");
  assertMatchesFresh(fCold, faultyBase, fh.env.display(fCold.value!), 1);
  const faultyRepainted = makeBlocks(4, { 0: { color: "#cc4422" } }, [faultyEntry]);
  fh.edit(faultyRepainted);
  const fRepaint = fh.env.compile("plaza");
  assertMatchesFresh(fRepaint, faultyRepainted, fh.env.display(fRepaint.value!), 1);
  assert.equal(fh.snapshots[1]!.counts.elementsLowered, 0);
});

function hall(): IAutoMovieEnvironmentDeclaration {
  const mat = { color: "#778899" };
  return {
    type: "environment",
    id: "hall",
    entries: [{
      type: "place",
      id: "bldg",
      content: {
        type: "building",
        wallThickness: 0.2,
        slabThickness: 0.2,
        finish: mat,
        levels: [{
          id: "ground",
          height: 2.8,
          rooms: [
            { id: "a", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
            { id: "b", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
          ],
          openings: [{
            id: "door",
            kind: "door",
            wall: { from: "a", to: "b" },
            fill: { type: "void", width: 1.0, height: 2.1 },
          }],
        }],
      },
    }],
  };
}

test("routes across compiled environment links via installEnvironment.linkRoute (#8784)", () => {
  const decl = hall();
  const ctx = {
    digest: digestTestContent,
    member: (_t: string, id: string) =>
      id === "hall"
        ? { id: "hall", field: (name: string) => (name === "entries" ? { value: decl.entries } : undefined) }
        : undefined,
  };
  type Def = { name: string; execute: (c: unknown, asked: { input: unknown }) => { readonly value: unknown } };
  const registry = {
    register: (def: Def) => (_c: unknown, asked: { input: unknown }) => def.execute(ctx, asked),
  } as unknown as IAutoMovieCompilerRegistry;
  const req = {
    run: (_s: unknown, ask: (c: unknown) => unknown) => ask(ctx),
  } as unknown as IAutoMovieCompilerRequest;
  const env = installEnvironment(registry)(req);
  const compiled = env.compile("hall");
  assert.ok(compiled.success, JSON.stringify(compiled.success ? null : compiled.errors));
  const body = {
    shapes: [{
      id: "body",
      material: "",
      kind: "capsule" as const,
      radius: 0.2,
      halfLength: 0.65,
      transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
    contacts: [{ x: 0, z: 0 }],
    turning: { radius: 0, courses: [0] },
    slope: 0.7,
    step: 0.3,
    gap: 0.1,
  };
  const opened: string[] = [];
  const res = env.linkRoute({
    environment: compiled.value,
    from: "hall/bldg/ground/a",
    to: "hall/bldg/ground/b",
    body,
    onLinkOpened: (link) => opened.push(link.connectorId),
  });
  assert.ok(res.success, JSON.stringify(res.success ? null : res.errors));
  assert.ok(res.value.pieces.length >= 1);
  assert.ok(opened.length >= 1);
});

test("public AutoMovieGeometryEnvironment.install reuses lazy indexes and linkRoute graph across repeated queries", (): void => {
  let collisionReads: number = 0;
  let patchReads: number = 0;
  let anchorReads: number = 0;
  let drawingReads: number = 0;
  let portalReads: number = 0;
  let linkReads: number = 0;
  let waterReads: number = 0;
  const kept = new Map<string, unknown>();

  const wrapState = (state: IEnvironmentState): IEnvironmentState => ({
    ...state,
    get collisions() {
      ++collisionReads;
      return state.collisions;
    },
    get patches() {
      ++patchReads;
      return state.patches;
    },
    get anchors() {
      ++anchorReads;
      return state.anchors;
    },
    get drawings() {
      ++drawingReads;
      return state.drawings;
    },
    get portals() {
      ++portalReads;
      return state.portals;
    },
    get links() {
      ++linkReads;
      return state.links;
    },
    get waters() {
      ++waterReads;
      return state.waters;
    },
  });

  const ctx = {
    digest: digestTestContent,
    member: () => ({
      id: "yard",
      field: (name: string) => (name === "entries" ? { value: entries } : undefined),
    }),
  };
  type Def = {
    name: string;
    key?: (input: unknown) => unknown;
    execute: (context: unknown, asked: { input: unknown }) => { value: unknown };
  };
  const registry = {
    register: (def: Def) => (_: unknown, asked: { input: unknown }) => {
      const key = def.name === "environment.source"
        ? def.name + digestTestContent(asked.input)
        : def.key && def.name + String(def.key(asked.input));
      if (key !== undefined && kept.has(key)) return kept.get(key);
      const answer = def.execute(ctx, asked);
      const wrapped = def.name === "environment.layout" && answer.value !== null
        ? { ...answer, value: wrapState(answer.value as IEnvironmentState) }
        : answer;
      if (key !== undefined) kept.set(key, wrapped);
      return wrapped;
    },
  } as unknown as IAutoMovieCompilerRegistry;
  const request = {
    run: (_: unknown, ask: (context: unknown) => unknown) => ask(ctx),
  } as unknown as IAutoMovieCompilerRequest;

  const env = AutoMovieGeometryEnvironment.install(registry)(request);
  const compiled = env.compile("yard");
  assert.ok(compiled.success);
  const spaceId: string = compiled.value.spaces[0]!.id;

  const cBefore: number = collisionReads;
  const w0 = env.collisionWorld("yard");
  const w1 = env.collisionWorld("yard");
  assert.ok(w0.success && w1.success);
  assert.equal(w0.value.key, w1.value.key);
  assert.equal(collisionReads, cBefore + 1);

  const pBefore: number = patchReads;
  for (let i: number = 0; i < 10; ++i) {
    assert.ok(env.supports({ environment: "yard", spaceId }).success);
  }
  assert.equal(patchReads, pBefore + 1);

  const dBefore: number = drawingReads;
  for (let i: number = 0; i < 10; ++i) {
    assert.ok(env.display("yard").success);
  }
  assert.equal(drawingReads, dBefore + 1);

  const aBefore: number = anchorReads;
  for (let i: number = 0; i < 10; ++i) {
    assert.equal(env.anchor({ environment: "yard", path: ["absent"] }).success, false);
  }
  assert.equal(anchorReads, aBefore + 1);

  const body: IAutoMovieRoutePlan.IBody = {
    shapes: [],
    contacts: [{ x: 0, z: 0 }],
    turning: { radius: 0, courses: [0] },
    slope: 0.5,
    step: 0.2,
    gap: 0.1,
  };
  const prBefore: number = portalReads;
  const linksBefore: number = linkReads;
  const waterBefore: number = waterReads;
  for (let i: number = 0; i < 5; ++i) {
    assert.equal(env.linkRoute({ environment: "yard", from: "missing-a", to: "missing-b", body }).success, false);
  }
  assert.equal(portalReads, prBefore + 1);
  assert.equal(linkReads, linksBefore);
  assert.equal(waterReads, waterBefore);
});

test("bridges that are removed, added, moved and narrowed change solids and routes on one tree", () => {
  type Definition = {
    name: string;
    identity?: (input: unknown) => string;
    execute: (context: unknown, asked: { input: unknown }, before?: unknown) => { readonly value: unknown };
  };
  const open = () => {
    let current: readonly IAutoMovieEnvironmentEntry[] = [];
    const before = new Map<string, unknown>();
    const indexes: { base(): unknown }[] = [];
    const context = {
      digest: digestTestContent,
      member: () => ({ id: "yard", field: (name: string) => name === "entries" ? { value: current } : undefined }),
    };
    const registry = {
      register: (definition: Definition) => (_: unknown, asked: { input: unknown }) => {
        const unit = definition.identity && definition.name + definition.identity(asked.input);
        const answer = definition.execute(context, asked, unit === undefined ? undefined : before.get(unit));
        if (unit !== undefined && answer.value !== null) before.set(unit, answer.value);
        if (definition.name === "environment.solids") indexes.push(answer.value as { base(): unknown });
        if (definition.name !== "environment.layout") return answer;
        // Rebuilt layouts can have equal bounds without sharing row objects.
        const state = answer.value as IEnvironmentState;
        return { ...answer, value: {
          ...state, collisions: structuredClone(state.collisions),
          portals: structuredClone(state.portals), links: structuredClone(state.links),
        } };
      },
    } as unknown as IAutoMovieCompilerRegistry;
    const environment = installEnvironment(registry)({
      run: (_: unknown, ask: (context: unknown) => unknown) => ask(context),
    } as unknown as IAutoMovieCompilerRequest);
    return (next: readonly IAutoMovieEnvironmentEntry[]) => {
      current = next;
      const compiled = environment.compile("yard");
      assert.ok(compiled.success, compiled.success ? "" : JSON.stringify(compiled.errors));
      const index = indexes.at(-1)!;
      return { index, read: () => observe(environment, compiled.value) };
    };
  };

  const body: IAutoMovieRoutePlan.IBody = {
    manners: [{ id: "ride", support: "carrier" }],
    shapes: [{ id: "body", material: "", kind: "capsule", radius: 0.2, halfLength: 0.4,
      transform: { position: { x: 0, y: 0.6, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
    contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.7, step: 0.3, gap: 0.1,
  };
  // The middle of the direct bridge, a corner of both bridges at the post `d` and a corner where `d` can go.
  const probes = [{ x: 6, z: 0 }, { x: 4.2, z: 3.3 }, { x: 4, z: 7.4 }];
  function observe(environment: IAutoMovieCompilerEnvironment, yard: IAutoMovieCompiledEnvironment) {
    const near = probes.map(({ x, z }) => {
      const point = { x, y: -0.05, z };
      return environment.collisionWithin({ environment: yard, bound: { min: point, max: point } });
    });
    const opened: string[] = [];
    const route = environment.linkRoute({
      environment: yard, from: "yard/a", to: "yard/c", body,
      onLinkOpened: (link) => opened.push(link.connectorId),
    });
    return { near, route, opened, graph: environment.routeGraph(yard) };
  }

  const SPANS = { ab: ["a", "b"], bc: ["b", "c"], ad: ["a", "d"], dc: ["d", "c"], ae: ["a", "e"], ec: ["e", "c"] } as const;
  type Span = keyof typeof SPANS;
  const declare = (
    spans: readonly Span[], { d = 3, width = 1 }: { readonly d?: number; readonly width?: number } = {},
  ): readonly IAutoMovieEnvironmentEntry[] => {
    const post = (id: string, x: number, z: number): IAutoMovieEnvironmentEntry => ({
      type: "place", id, place: { offset: { x, y: 0, z } },
      content: { type: "mass", height: 1, finish, outline: { type: "rectangle", x: 50, z: 50, width: 1, depth: 1 } },
    });
    return [
      post("a", 0, 0), post("b", 4, 0), post("c", 8, 0), post("e", 4, -3), post("d", 4, d),
      ...spans.map((id): IAutoMovieEnvironmentEntry => ({ type: "connect", id, content: {
        type: "passage", support: "carrier", from: [SPANS[id][0]], to: [SPANS[id][1]],
        width: id === "ad" ? width : 1, finish, form: { type: "bridge", thickness: 0.1 },
      } })),
      ...Array.from({ length: 24 }, (_, i) => post(`far${i}`, 3 * i, 40)),
    ];
  };

  const whole: readonly Span[] = ["ab", "bc", "ad", "dc", "ae", "ec"];
  const detours: readonly Span[] = ["ab", "ad", "dc", "ae", "ec"];
  // Both detours over (4, 3) and (4, -3) are 5 + 5 m long, and the direct way is 8 m.
  // Over (4, 7.5) each bridge is 8.5 m. The body is 0.4 m wide, more than the narrow bridge.
  const steps: readonly {
    readonly entries: readonly IAutoMovieEnvironmentEntry[];
    readonly near: readonly (readonly Span[])[];
    readonly length?: number;
    readonly by?: readonly Span[];
  }[] = [
    { entries: declare(whole), near: [["bc", "dc", "ec"], ["ad", "dc"], []], length: 8, by: ["ab", "bc"] },
    { entries: declare(detours), near: [["dc", "ec"], ["ad", "dc"], []], length: 10, by: ["ad", "dc"] },
    { entries: declare(["ab", "ae", "ec", "ad", "dc"]), near: [["ec", "dc"], ["ad", "dc"], []], length: 10, by: ["ae", "ec"] },
    { entries: declare(["ab", "ad", "ae"]), near: [[], ["ad"], []] },
    { entries: declare(["ab", "ad", "dc", "ae"]), near: [["dc"], ["ad", "dc"], []], length: 10, by: ["ad", "dc"] },
    { entries: declare(detours, { d: 7.5 }), near: [["dc", "ec"], ["ad", "dc"], ["ad", "dc"]], length: 10, by: ["ae", "ec"] },
    { entries: declare(detours, { width: 0.3 }), near: [["dc", "ec"], ["dc"], []], length: 10, by: ["ae", "ec"] },
    { entries: declare(whole), near: [["bc", "dc", "ec"], ["ad", "dc"], []], length: 8, by: ["ab", "bc"] },
  ];
  const lay = open();
  let tree: unknown;
  const kept = steps.map(({ entries, near, length, by }) => {
    const { index, read } = lay(entries);
    const answer = read();
    const control = open()(entries);
    assert.deepEqual(answer, control.read());
    assert.deepEqual(answer.near.map((found) => {
      assert.ok(found.success);
      return [...new Set(found.value.map(({ entryId }) => entryId.split("/")[1]))];
    }), near);
    // Each bridge is bidirectional. Once one end is settled the reverse cannot improve it.
    const spans = entries.filter(({ type }) => type === "connect").map(({ id }) => `yard/${id}`);
    assert.ok(answer.opened.length <= spans.length);
    assert.equal(new Set(answer.opened).size, answer.opened.length);
    for (const id of answer.opened) assert.ok(spans.includes(id), id);
    const { route } = answer;
    assert.equal(route.success, length !== undefined);
    if (length === undefined) assert.deepEqual(route.success || route.errors.map(({ kind }) => kind), ["disconnected"]);
    else {
      assert.ok(Math.abs(route.value!.length - length) < 1e-9);
      if (by) assert.deepEqual(route.value!.pieces.map(({ connectorId }) => connectorId), by.map((id) => `yard/${id}`));
    }
    // The first version builds the only tree of the session, and each fresh one its own.
    tree ??= index.base();
    assert.ok(tree);
    assert.equal(index.base(), tree);
    assert.notEqual(control.index.base(), tree);
    return { read, answer };
  });
  for (const { read, answer } of kept) assert.deepEqual(read(), answer);
});

test("installed door routes retain water depth across terrain edits and undo", () => {
  const flooded = (height: number): readonly IAutoMovieEnvironmentEntry[] => [
    ...hall().entries,
    {
      type: "place", id: "land",
      place: { offset: { x: 8, y: 0, z: 4 }, turn: { x: 0, y: 1, z: 0, w: 0 } },
      content: {
        type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish,
        relief: { type: "plane", height },
        water: [{
          id: "pond", height, depth: 2, grade: { cut: 1, fill: 1 }, finish,
          outline: { type: "rectangle", x: 3, z: 1, width: 2, depth: 2 },
        }],
      },
    },
  ];
  const { environment, edit } = yard();
  const body: IAutoMovieRoutePlan.IBody = {
    shapes: [], contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] },
    slope: 0.5, step: 0.2, gap: 0.1,
  };
  const trip = { from: "yard/bldg/ground/a", to: "yard/bldg/ground/b", body };
  const wade = { ...trip, body: { ...body, maxWaterDepth: 0.75 } };
  const low = flooded(0.5);
  edit(low);
  const kept = environment.compile("yard");
  assert.ok(kept.success);
  const dryOnly = environment.linkRoute({ ...trip, environment: kept.value });
  assert.equal(dryOnly.success, false);
  assert.equal(dryOnly.errors[0]!.kind, "depth");
  const shallow = environment.linkRoute({ ...wade, environment: kept.value });
  assert.equal(shallow.success, true);
  const named = environment.linkRoute({ ...wade, environment: "yard" });
  assert.ok(named.success);
  assert.deepEqual(named.value, shallow.value);
  assert.ok(kept.warnings?.length);
  assert.deepEqual(named.warnings, kept.warnings);
  assert.equal(shallow.warnings, undefined);
  const high = flooded(1.25);
  edit(high);
  const deep = environment.linkRoute({ ...wade, environment: "yard" });
  assert.equal(deep.success, false);
  assert.equal(deep.errors[0]!.kind, "depth");
  assert.equal(environment.linkRoute({ ...trip, environment: "yard", fluidDepth: () => null }).success, true);
  const fresh = yard();
  fresh.edit(high);
  assert.deepEqual(fresh.environment.linkRoute({ ...wade, environment: "yard" }), deep);
  assert.deepEqual(environment.linkRoute({ ...wade, environment: kept.value }), shallow);
  edit(low);
  assert.deepEqual(environment.linkRoute({ ...wade, environment: "yard" }), named);
});

describe("installed door routes through waters with waves", () => {
  interface IPond {
    readonly id: string;
    readonly x: number;
    readonly z: number;
    readonly width: number;
    readonly waves: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea;
  }
  /** Three rooms in a row with doors at x = 4 and x = 8, whose floors at y = 0 lie under the ponds. */
  const flooded = (ponds: readonly IPond[], height: number = 0.5): readonly IAutoMovieEnvironmentEntry[] => [
    {
      type: "place", id: "bldg",
      content: {
        type: "building", wallThickness: 0.2, slabThickness: 0.2, finish,
        levels: [{
          id: "ground", height: 2.8,
          rooms: ["a", "b", "c"].map((id, i) =>
            ({ id, outline: { type: "rectangle", x: 4 * i, z: 0, width: 4, depth: 4 } })),
          openings: [["a", "b"], ["b", "c"]].map(([from, to]) => ({
            id: from! + to!, kind: "door", wall: { from: from!, to: to! },
            fill: { type: "void", width: 1, height: 2.1 },
          })),
        }],
      },
    },
    {
      type: "place", id: "land",
      content: {
        type: "terrain", width: 12, depth: 10, tolerance: 0.01, finish,
        relief: { type: "plane", height },
        water: ponds.map(({ id, x, z, width, waves }) => ({
          id, height, depth: 2, grade: { cut: 1, fill: 1 }, finish, waves,
          outline: { type: "rectangle", x, z, width, depth: 2 },
        })),
      },
    },
  ];
  /** Crests of 0.125 m stand over both doors, a whole length and two from the origin. */
  const swell = (): IAutoMovieFluidWavesGerstner => ({
    type: "gerstner", level: 0,
    waves: [{ direction: { x: 1, y: 0, z: 0 }, length: 4, amplitude: 0.125, steepness: 0 }],
  });
  /** A law that tells two things of every sea that it runs, and what it was asked for. */
  const watchedLaw = () => {
    const run = createWaveLaw();
    const asked: unknown[] = [];
    const law: typeof run = (source) => {
      asked.push(source);
      const answer = run(source);
      return answer.success ? { ...answer, warnings: ["The crests are limited.", "The sea is coarse."].map((reason) => ({
        domain: "test", kind: "waves", severity: "warning", path: "$input.waves", value: null,
        expected: "Waves as they are stated.", reason, fix: "State calmer waves.",
      })) } : answer;
    };
    return { asked, law };
  };
  const body: IAutoMovieRoutePlan.IBody = {
    shapes: [], contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] },
    slope: 0.5, step: 0.2, gap: 0.1, maxWaterDepth: 0.75,
  };
  const trip = (from: string, to: string, maxWaterDepth: number = 0.75) => ({
    from: "yard/bldg/ground/" + from, to: "yard/bldg/ground/" + to, body: { ...body, maxWaterDepth },
  });
  type Answer = ReturnType<IAutoMovieCompilerEnvironment["linkRoute"]>;
  const warned = ({ warnings = [] }: Answer) => warnings.map((finding) =>
    [finding.severity, "segments" in finding ? finding.segments : null, finding.reason]);
  const refusals = (answer: Answer) => answer.success ? [] : answer.errors.map((error) =>
    [error.kind, ..."measured" in error ? [error.measured, error.bound] : []]);
  const both = (id: string) => ["The crests are limited.", "The sea is coarse."].map((reason) =>
    ["warning", ["land", "water", id, "waves"], reason]);

  test("tells each finding of one water once over two doors, on every read, edit and undo", () => {
    const { asked, law } = watchedLaw();
    const low = flooded([
      { id: "broad", x: 3, z: 1, width: 6, waves: swell() },
      // No door leads through this one, so its waves are nobody's question.
      { id: "aside", x: 3, z: 6, width: 6, waves: swell() },
    ]);
    const open = () => {
      const made = yard(undefined, undefined, undefined, undefined, law);
      made.edit(low);
      return made;
    };
    const { environment, edit } = open();
    const kept = environment.compile("yard");
    assert.ok(kept.success);
    const ask = (request: ReturnType<typeof trip>): Answer =>
      environment.linkRoute({ ...request, environment: kept.value });

    // A caller's own depths replace the water, so its waves are neither asked for nor told.
    const own = environment.linkRoute({ ...trip("a", "c", 0), environment: kept.value, fluidDepth: () => null });
    assert.equal(own.success, true);
    assert.deepEqual(warned(own), []);
    assert.equal(asked.length, 0);

    const first = ask(trip("a", "c"));
    assert.ok(first.success);
    assert.equal(first.value.pieces.length, 2);
    assert.deepEqual(warned(first), both("broad"));
    // Each door alone meets the same water, and so does the way back.
    for (const [from, to] of [["a", "b"], ["b", "c"], ["c", "a"]] as const) {
      const answer = ask(trip(from, to));
      assert.equal(answer.success, true);
      assert.deepEqual(warned(answer), both("broad"));
    }
    assert.deepEqual(ask(trip("a", "c")), first);

    // Rest level 0.5 m and crest 0.125 m over the floor. A refused route tells the same findings.
    assert.equal(ask(trip("a", "c", 0.625)).success, true);
    const deep = ask(trip("a", "c", 0.625 - 2 ** -53));
    assert.deepEqual(refusals(deep), [["depth", 0.625, 0.625 - 2 ** -53]]);
    assert.deepEqual(warned(deep), both("broad"));

    // By its name, the place tells what its compilation told before what the route met.
    const named = environment.linkRoute({ ...trip("a", "c"), environment: "yard" });
    assert.ok(named.success);
    assert.deepEqual(named.value, first.value);
    assert.deepEqual(named.warnings, [...(kept.warnings ?? []), ...(first.warnings ?? [])]);
    assert.equal(asked.length, 1);

    edit(flooded([{ id: "broad", x: 3, z: 1, width: 6, waves: swell() }], 1.25));
    const high = environment.compile("yard");
    assert.ok(high.success);
    const over = environment.linkRoute({ ...trip("a", "c"), environment: high.value });
    assert.deepEqual(refusals(over), [["depth", 1.375, 0.75]]);
    assert.deepEqual(warned(over), both("broad"));
    assert.equal(asked.length, 2);
    assert.deepEqual(ask(trip("a", "c")), first);
    edit(low);
    assert.deepEqual(environment.linkRoute({ ...trip("a", "c"), environment: "yard" }), named);
    assert.equal(asked.length, 2);

    assert.deepEqual(open().environment.linkRoute({ ...trip("a", "c"), environment: "yard" }), named);
  });

  test("keeps equal findings of two waters apart by the water that they are about", () => {
    const { law } = watchedLaw();
    const { environment, edit } = yard(undefined, undefined, undefined, undefined, law);
    edit(flooded([
      { id: "west", x: 3, z: 1, width: 2, waves: swell() },
      { id: "east", x: 7, z: 1, width: 2, waves: swell() },
    ]));
    const kept = environment.compile("yard");
    assert.ok(kept.success);
    for (let i = 0; i < 2; ++i) {
      const answer = environment.linkRoute({ ...trip("a", "c"), environment: kept.value });
      assert.equal(answer.success, true);
      assert.deepEqual(warned(answer), [...both("west"), ...both("east")]);
    }
    // A way through one door tells nothing of the other water, though its waves are known by now.
    assert.deepEqual(warned(environment.linkRoute({ ...trip("a", "b"), environment: kept.value })), both("west"));
  });

  test("refuses a door whose waves are unknown and tells why beside what the other water told", () => {
    const { law } = watchedLaw();
    const { environment, edit } = yard(undefined, undefined, undefined, undefined, law);
    edit(flooded([
      { id: "west", x: 3, z: 1, width: 2, waves: swell() },
      { id: "east", x: 7, z: 1, width: 2, waves: {
        type: "sea", level: 0, wind: { x: 0, y: 0, z: 0 }, shortest: 1, count: 4, choppiness: 0, seed: "calm",
      } },
    ]));
    const kept = environment.compile("yard");
    assert.ok(kept.success);
    for (let i = 0; i < 2; ++i) {
      const answer = environment.linkRoute({ ...trip("a", "c"), environment: kept.value });
      assert.deepEqual(refusals(answer), [["depth", null, 0.75]]);
      assert.deepEqual(warned(answer), [
        ...both("west"), ["warning", ["land", "water", "east", "waves"], "These waves have no surface."],
      ]);
    }
  });

  test("tells a missing wave law once for a water that two doors cross", () => {
    const { environment, edit } = yard();
    edit(flooded([{ id: "broad", x: 3, z: 1, width: 6, waves: swell() }]));
    const kept = environment.compile("yard");
    assert.ok(kept.success);
    const answer = environment.linkRoute({ ...trip("a", "c"), environment: kept.value });
    assert.deepEqual(refusals(answer), [["depth", null, 0.75]]);
    assert.deepEqual(warned(answer), [[
      "warning", ["land", "water", "broad", "waves"],
      "No wave law was supplied to the reader of this water, so its waves are not known.",
    ]]);
  });
});

test("rejects malformed missing part placement, out-of-range finish metallic/roughness, and object course while preserving siblings", () => {
  const { environment, edit } = yard(
    undefined,
    undefined,
    () => ({ success: false, value: null, errors: [] }),
  );
  const baseEntries: readonly IAutoMovieEnvironmentEntry[] = hall().entries;
  // 1. Out-of-range finish metallic & roughness produce findings on the exact field segment.
  edit([
    ...baseEntries,
    {
      type: "place",
      id: "bad-metal",
      content: {
        type: "mass",
        outline: { type: "rectangle", x: 12, z: 0, width: 2, depth: 2 },
        height: 1,
        finish: { color: "#223344", metallic: 2, roughness: 0.4 },
      },
    },
  ]);
  const badMetal = environment.compile("yard");
  assert.equal(badMetal.success, false);
  assert.ok(
    badMetal.errors.some((e) => e.segments.includes("metallic")),
    JSON.stringify(badMetal.errors),
  );

  // 2. Malformed `{ part: undefined }` model produces finding without throwing and preserves siblings.
  edit([
    ...baseEntries,
    {
      type: "place",
      id: "target",
      content: {
        type: "object",
        model: { part: undefined } as unknown as IAutoMovieEnvironmentModelSource,
      },
    },
  ]);
  const missingPart = environment.compile("yard");
  assert.equal(missingPart.success, false);
  assert.ok(
    missingPart.errors.some((e) => e.segments.includes("target")),
    JSON.stringify(missingPart.errors),
  );

  // 3. Recovery restores clean compile with zero findings.
  edit(baseEntries);
  const restored = environment.compile("yard");
  assert.equal(restored.success, true);
});

test("enforces carrier section pair vs outlines exclusivity and counted coupling validation with edit/undo parity", () => {
  const { environment, edit, model, landing } = shuttle();
  const baseFinish = { color: "#666666", metallic: 0.4, roughness: 0.5 };
  const plainOutline = [
    { x: -0.05, y: -0.1 },
    { x: 0.05, y: -0.1 },
    { x: 0.05, y: 0 },
    { x: -0.05, y: 0 },
  ] as const;
  const pin = (y: number) => ({
    frame: { xyz: [0, y, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] }, accepts: "both",
  } as const);
  const door = { part: {
    type: "assembly", base: "post",
    uses: {
      post: { part: { type: "frame", ports: { track: pin(1) }, sites: {
        gate: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
          surface: { type: "rectangle", width: 1, depth: 0.04 }, width: 1, height: 2 },
      } } },
      panel: { part: { type: "leaf", ports: { pin: pin(0) },
        element: { shape: { type: "box", width: 1, height: 2, depth: 0.04 },
          material: "wood", weight: { type: "measured", kg: 8 } } } },
    },
    joins: { move: { type: "slide", from: { use: "post", name: "track" },
      to: { use: "panel", name: "pin" }, range: [-1, 1], home: 0 } },
    sites: { gate: { use: "post", name: "gate" } }, controls: { travel: { joint: "move" } },
  } } as const;
  const doorFill = { type: "model", model: door, aperture: "gate", joints: ["travel"] } as const;
  const makeCarrier = (
    sections: readonly Record<string, unknown>[],
    couplings?: readonly Record<string, unknown>[],
  ): readonly IAutoMovieEnvironmentEntry[] => [
    {
      id: "line",
      type: "place",
      content: {
        type: "carrier",
        way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 6 }] },
        cars: [{ id: "car", model, rest: "A" }],
        stops: [{ id: "A", at: 0, site: "right", landing, doors: { fill: doorFill, wall: 0.05 }, gap: 0.2 }],
        sections: sections as never,
        ...(couplings ? { couplings: couplings as never } : {}),
      },
    },
  ];

  // 1. Valid exclusive pair + sibling plain outlines compile cleanly and expose track.sections.
  const validSections = [
    { id: "rails", pair: { gauge: 1.0, width: 0.2, height: 0.15 }, finish: baseFinish },
    { id: "beam", outlines: [plainOutline], finish: baseFinish },
  ];
  const validEntries = makeCarrier(validSections);
  edit(validEntries);
  const ok = environment.compile("yard");
  assert.equal(ok.success, true, JSON.stringify(ok.success ? [] : ok.errors));
  const trackOk = environment.track({ environment: ok.value, path: ["line"] });
  assert.equal(trackOk.success, true);
  assert.deepEqual(
    trackOk.value?.sections?.map((s) => [s.id, s.outlines.length]),
    [["rails", 2], ["beam", 1]],
  );

  // 2. Dual { pair, outlines } is rejected on pair while sibling beam survives.
  edit(makeCarrier([
    {
      id: "rails",
      pair: { gauge: 1.0, width: 0.2, height: 0.15 },
      outlines: [plainOutline],
      finish: baseFinish,
    },
    { id: "beam", outlines: [plainOutline], finish: baseFinish },
  ]));
  const dual = environment.compile("yard");
  assert.equal(dual.success, false);
  assert.ok(
    dual.errors.some((e) => e.segments.at(-2) === "rails" && e.segments.at(-1) === "pair"),
    JSON.stringify(dual.errors),
  );
  const trackDual = environment.track({ environment: dual.value!, path: ["line"] });
  assert.deepEqual(trackDual.value?.sections?.map((s) => s.id), ["beam"]);

  // 3. Absent {} (neither pair nor outlines) is rejected on outlines while sibling beam survives.
  edit(makeCarrier([
    { id: "rails", finish: baseFinish },
    { id: "beam", outlines: [plainOutline], finish: baseFinish },
  ]));
  const absent = environment.compile("yard");
  assert.equal(absent.success, false);
  assert.ok(
    absent.errors.some((e) => e.segments.at(-2) === "rails" && e.segments.at(-1) === "outlines"),
    JSON.stringify(absent.errors),
  );
  const trackAbsent = environment.track({ environment: absent.value!, path: ["line"] });
  assert.deepEqual(trackAbsent.value?.sections?.map((s) => s.id), ["beam"]);

  // 4. Positive counted coupling with real resolvable door & car compiles cleanly; varying only factor rejects invalid counts.
  const countedCoupling = (factor: number) => [
    {
      type: "sum",
      terms: [
        { coordinate: { thing: ["stops", "A", "doors"], joint: "travel" }, factor, count: true },
        { coordinate: { thing: ["stops", "A"], joint: "car" }, factor: 1, count: true },
      ],
      range: { least: 0, most: 0 },
    },
  ];
  edit(makeCarrier(validSections, countedCoupling(10)));
  const okCount = environment.compile("yard");
  assert.equal(okCount.success, true, JSON.stringify(okCount.success ? [] : okCount.errors));

  for (const badFactor of [-1, 0, 1.5]) {
    edit(makeCarrier(validSections, countedCoupling(badFactor)));
    const badCount = environment.compile("yard");
    assert.equal(badCount.success, false);
    assert.equal(badCount.errors.length, 1, JSON.stringify(badCount.errors));
    assert.deepEqual(badCount.errors[0]!.segments.slice(-3), ["terms", 0, "factor"]);
    assert.deepEqual(
      environment.track({ environment: badCount.value!, path: ["line"] }).value?.sections?.map((s) => s.id),
      ["rails", "beam"],
    );
  }

  // 5. Undo restores original valid pair + beam + counted coupling state identically.
  edit(makeCarrier(validSections, countedCoupling(10)));
  const undoneCount = environment.compile("yard");
  assert.equal(undoneCount.success, true);
  edit(validEntries);
  const undone = environment.compile("yard");
  assert.equal(undone.success, true);
  assert.deepEqual(
    environment.track({ environment: undone.value, path: ["line"] }).value?.sections,
    trackOk.value?.sections,
  );
});

test("reports non-part outlined opening frame excess once at fill without resizing or penalizing arches", () => {
  const harness = createCachedModelHarness();
  const { environment, edit } = yard(undefined, undefined, undefined, harness.view);
  const makeBuilding = (
    width: number,
    height: number,
    outline: readonly { readonly x: number; readonly y: number }[],
  ): readonly IAutoMovieEnvironmentEntry[] => {
    const modelId = `pane-${width}-${height}`;
    const modelDecl = {
      type: "model" as const,
      id: modelId,
      name: modelId,
      draw: { family: "pane", units: {} },
      parts: [{ id: "panel", shape: { type: "box" as const, width, height, depth: 0.04 } }],
      physics: null,
    };
    harness.set(modelDecl);
    harness.set(modelDecl, [
      { type: "environment", id: "yard" },
      { type: "place", id: "house" },
    ]);
    return [
      {
        id: "house",
        type: "place",
        content: {
          type: "building",
          wallThickness: 0.15,
          slabThickness: 0.1,
          finish,
          floor: finish,
          stairs: [],
          levels: [
            {
              id: "ground",
              height: 3,
              rooms: [
                { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } },
              ],
              openings: [
                {
                  id: "exit",
                  kind: "door",
                  wall: { from: "hall", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } },
                  along: { align: "center", offset: 0 },
                  sill: 0,
                  outline,
                  fill: { type: "model", model: { type: "reference", target: "model", id: modelId } },
                },
              ],
            },
          ],
        },
      },
    ];
  };
  const rectOutline = [
    { x: -0.5, y: 0 },
    { x: 0.5, y: 0 },
    { x: 0.5, y: 2 },
    { x: -0.5, y: 2 },
  ] as const;
  const archOutline = [
    { x: -0.5, y: 0 },
    { x: 0.5, y: 0 },
    { x: 0.5, y: 1.5 },
    { x: 0.35, y: 1.85 },
    { x: 0, y: 2 },
    { x: -0.35, y: 1.85 },
    { x: -0.5, y: 1.5 },
  ] as const;

  // 1. Exact fit rectangular outline and arched outline both compile with zero errors.
  edit(makeBuilding(1, 2, rectOutline));
  const okRect = environment.compile("yard");
  assert.equal(okRect.success, true, JSON.stringify(okRect.success ? [] : okRect.errors));

  edit(makeBuilding(1, 2, archOutline));
  const okArch = environment.compile("yard");
  assert.equal(okArch.success, true, JSON.stringify(okArch.success ? [] : okArch.errors));

  // 2. Oversize width (1.2 m), oversize height (2.2 m), and both each emit exactly 1 finding at fill without resizing.
  for (const [w, h] of [[1.2, 2], [1, 2.2], [1.2, 2.2]] as const) {
    edit(makeBuilding(w, h, rectOutline));
    const bad = environment.compile("yard");
    assert.equal(bad.success, false);
    assert.equal(bad.errors.length, 1, JSON.stringify(bad.errors));
    const err = bad.errors[0]!;
    assert.equal(err.kind, "placement");
    assert.ok(err.segments.includes("exit") && err.segments.includes("fill"), JSON.stringify(err));
    const pane = bad.value!.placements.find(({ path }) => path.at(-1) === "exit");
    assert.ok(pane?.bounds);
    assert.ok(Math.abs(pane.bounds.max.x - pane.bounds.min.x - w) < 1e-9);
    assert.ok(Math.abs(pane.bounds.max.y - pane.bounds.min.y - h) < 1e-9);
  }

  // 3. Undo restores clean compile with zero findings.
  edit(makeBuilding(1, 2, rectOutline));
  const restored = environment.compile("yard");
  assert.equal(restored.success, true);
});
