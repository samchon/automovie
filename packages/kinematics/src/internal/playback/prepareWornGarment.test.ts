import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel as Model,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionGarmentFit,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieModelProducts as Products,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRig } from "../performance/retainedRigs";
import type { IReplayInput } from "./IReplayInput";
import { prepareGarmentLevels } from "./prepareGarmentLevels";
import { prepareMaterials } from "./prepareMaterials";
import { prepareWornGarment } from "./prepareWornGarment";

const zero = { x: 0, y: 0, z: 0 };
const upright = { ...zero, w: 1 };
const CLEARANCE: number = 0.01;

/** Hips one metre up with one leg that swings forward by an angle in radians. */
function pose(angle: number): IAutoMovieResolvedBone[] {
  const bones: IAutoMovieResolvedBone[] = [];
  const turn = { x: -Math.sin(angle / 2), y: 0, z: 0, w: Math.cos(angle / 2) };
  bones[Index.hips] = { bone: "hips", localRotation: upright, worldPosition: { ...zero, y: 1 }, worldRotation: upright };
  bones[Index.leftUpperLeg] = { bone: "leftUpperLeg", localRotation: turn,
    worldPosition: { x: 0.1, y: 1, z: 0 }, worldRotation: turn };
  bones[Index.leftLowerLeg] = { bone: "leftLowerLeg", localRotation: upright, worldRotation: turn,
    worldPosition: Rigid.preparePoint({ position: { x: 0.1, y: 1, z: 0 }, rotation: turn })({ x: 0, y: -0.5, z: 0 }) };
  return bones;
}

const root = { position: { x: 2, y: 0, z: 0 }, rotation: upright };
const fit: IAutoMovieMotionGarmentFit = {
  type: "layer", layer: "panel", band: { joint: "hips", depth: 0 }, colliders: [], selfCollision: true,
  dressing: { type: "reference", target: "dressing", id: "coat", location: { file: "a.ts", line: 1, column: 1 }, scope: [] },
  solver: { fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 1, referenceSpeed: 1, maxSteps: 2 },
};

/** A dressing of one layer and the person who wears it for half a second. */
function stage(
  worn: Pick<Products["layers"][number], "origin" | "rest">,
  topology: IAutoMovieGarmentTopology,
  joints: Products["wearer"]["joints"],
  ids: readonly string[] = ["panel"],
  panels: Products["layers"][number]["cut"]["pattern"]["panels"] = [],
) {
  const rig: IRig = {
    parents: new Map([["hips", null], ["leftUpperLeg", "hips"], ["leftLowerLeg", "leftUpperLeg"]]), sites: new Map(),
    skeleton: { id: "rig", bones: [] }, resolve: () => pose(0),
    geometry: { joints: [], collisionExclusions: [], segments: [
      { bone: "hips", shapes: [] },
      { bone: "leftLowerLeg", shapes: [{ id: "shin", material: "", kind: "sphere", radius: 0.05,
        transform: { position: zero, rotation: upright } }] },
    ] },
  };
  const layers: Products["layers"] = ids.map((id, i) => ({
    id, ...worn, stance: [],
    support: { clearance: CLEARANCE * (i + 1), stretch: 0.1, fabric: {
      id: "sheet", density: 1, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
    } },
    cut: { name: "cut", pattern: { panels }, outlines: [], solution: {}, seams: [], closures: [], density: 1,
      holds: [], sites: [], folds: [], overlays: [], placements: {}, topology },
    surface: { domain: "panel", step: 0, bounds: null,
      mesh: { positions: [], indices: [], normals: null, skin: null, uvs: null } },
  }));
  const products: Partial<Products> = { layers, wearer: { positions: [], indices: [], joints } };
  const model = { product<const R extends Model.IProduct>(...[, query]: R) {
    const name: R[1]["type"] = query.type;
    const value: Products[R[1]["type"]] | undefined = products[name];
    assert.ok(value);
    return { success: true as const, value };
  } };
  const reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 0.5 }, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
    performers: [{ id: "person", root, bones: pose(1 + filmSecond), placement: null, frames: [], polygon: null,
      motion: null, clinical: null, velocity: null, angularVelocity: null, surfaces: [], bindings: [], travel: [],
      limbs: [], layers: [], coverage: null }],
  } }), undefined, undefined, undefined, new Map([["person", rig]]));
  return { model, reader };
}

test("the solids walk from the fitted stance to the entry pose on arcs finer than the clearance", () => {
  const { model, reader } = stage(
    { origin: zero, rest: { rest: [], mass: [], indices: [], solver: { stretchCompliance: 0, dihedralCompliance: 0 } } },
    { flat: [], panels: [], particles: [], indices: [], masses: [], seams: [], rims: [] }, {});
  const domain: IAutoMovieMotionIndexedCloth = {
    type: "indexed-cloth", version: 1, id: "coat", units: "meter", rest: [], mass: [], indices: [], states: [],
    anchors: [], colliders: [], wind: null, selfCollision: true, solver: { ...fit.solver, stretchCompliance: 0 },
  };
  const boundaries = [0, 1, 2].map((step) => ({ step, anchors: [], capsules: [] }));
  const result = prepareWornGarment({ model, reader, wearer: "person", fit, domain, boundaries, path: [] });
  assert.ok(result.success, JSON.stringify(result));
  const { solids, approach, frames } = result.value;
  assert.deepEqual(solids.map(({ id, parent }) => [id, parent]),
    [["hips", null], ["leftUpperLeg", "hips"], ["leftLowerLeg", "hips"]]);
  const place = (angle: number) => V.add(root.position, pose(angle)[Index.leftLowerLeg]!.worldPosition);
  for (const [step, row] of frames.entries()) assert.ok(V.distance(row[2]!.position, place(1 + step / 4)) < 1e-12);
  assert.ok(V.distance(approach[0]![2]!.position, place(0)) < 1e-12);
  assert.ok(V.distance(approach.at(-1)![2]!.position, place(1)) < 1e-12);
  for (const [i, row] of approach.entries()) {
    const knee = row[2]!.position;
    assert.ok(Math.abs(V.distance(knee, row[1]!.position) - 0.5) < 1e-12);
    const next = approach[i + 1]?.[2]!.position;
    if (next) assert.ok(0.5 - V.distance(V.scale(V.add(knee, next), 0.5), row[1]!.position) <= CLEARANCE);
  }
});

test("layers of one dressing are solved from the skin outward, each over the next inward", () => {
  const { model, reader } = stage(
    { origin: { ...zero, y: 1 }, rest: { rest: [0, 1, 0, 1, 1, 0, 0, 0, 0], mass: [1, 1, 1], indices: [0, 2, 1],
      solver: { stretchCompliance: 0, dihedralCompliance: 0 } } },
    { flat: [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 0, y: 0 }], panels: ["p", "p", "p"], particles: [0, 1, 2],
      indices: [0, 2, 1], masses: [1, 1, 1], seams: [], rims: [] },
    { hips: { ...zero, y: 1 } }, ["vest", "shirt", "coat"]);
  const prop = (layer: string, solver: IAutoMovieMotionGarmentFit["solver"] = fit.solver) => ({ id: layer, points: {}, frame: root,
    soft: { type: "clothFollow" as const, wearer: "person", cloth: { ...fit, layer, solver } } });
  const still: Float64Array = Float64Array.of(0, 1, 0, 1, 1, 0, 0, 0, 0);
  function play(props: ReturnType<typeof prop>[], failing?: string) {
    const inputs: IReplayInput[] = [];
    const bound = prepareMaterials(reader, props, ["person"], (input) => {
      inputs.push(input);
      return { success: true, value: input.domain.id === failing ? { success: false, value: null, errors: [] }
        : { success: true, value: { approach: [], frames: [still, still, still], forces: [], rims: new Map() } } };
    }, undefined, { model, selection: { target: "performance", id: "act" } });
    return { inputs, bound };
  }
  // The shirt of the dressing is not staged.
  const { inputs, bound } = play([prop("coat"), prop("vest")]);
  assert.ok(bound.success, JSON.stringify(bound));
  assert.deepEqual(inputs.map(({ domain, under }) => [domain.id, under?.domain.id]), [["vest", undefined], ["coat", "vest"]]);
  assert.equal(inputs[1]!.under, inputs[0]);
  // The coat stands farther off, and still goes through the vest's poses.
  assert.deepEqual(inputs[1]!.worn!.approach, inputs[0]!.worn!.approach);
  const drawn = bound.value.read({ filmSecond: 0.25 });
  assert.ok(drawn.success);
  assert.deepEqual(drawn.value.effects.map((effect) => "subject" in effect && effect.subject), ["coat", "vest"]);

  const torn = play([prop("coat"), prop("vest")], "vest").bound;
  assert.ok(!torn.success);
  assert.match(torn.errors[0]!.reason, /vest under this one/);
  const uneven = play([prop("vest"), prop("coat", { ...fit.solver, fixedStepDuration: 0.125, maxSteps: 4 })]).bound;
  assert.ok(!uneven.success);
  assert.match(uneven.errors[0]!.reason, /common steps/);
});

test("a garment of a distant wearer is solved by a coarser mesh of its own cut", () => {
  // Nine particles on a square whose corners alone the coarser mesh needs.
  const flat = Array.from({ length: 9 }, (_, i) => ({ x: (i % 3) / 2, y: Math.floor(i / 3) / 2 }));
  const indices = [0, 1, 3, 4].flatMap((a) => [a, a + 1, a + 3, a + 1, a + 4, a + 3]);
  const mass = flat.map(() => 1);
  const corners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  const { model, reader } = stage(
    { origin: { ...zero, y: 1 }, rest: { rest: flat.flatMap(({ x, y }) => [x, y, 0]), mass, indices,
      solver: { stretchCompliance: 0, dihedralCompliance: 0 } } },
    { flat, panels: flat.map(() => "p"), particles: flat.map((_, i) => i), indices, masses: mass, seams: [],
      rims: [{ particles: [0, 1, 2, 5, 8, 7, 6, 3], names: new Array<string>(8).fill("edge") }] },
    { hips: { ...zero, y: 1 } }, ["panel"], [{ id: "p", grain: { x: 0, y: 1 }, edges: corners.map((from, i) =>
      ({ id: String(i), points: [from, corners[(i + 1) % 4]!], sampled: true, allowance: 0, opening: "edge" })) }]);
  const read = (spacing: number) => {
    let input: IReplayInput | undefined;
    const bound = prepareMaterials(reader, [{ id: "coat", points: {}, frame: root,
      soft: { type: "clothFollow" as const, wearer: "person", cloth: { ...fit, control: { spacing } } } }], ["person"], (given) => {
      input = given;
      const rest = Float64Array.from((given.domain as IAutoMovieMotionIndexedCloth).rest);
      return { success: true, value: { success: true, value: { approach: [], frames: [rest, rest, rest], forces: [], rims: new Map() } } };
    }, undefined, { model, selection: { target: "performance", id: "act" } });
    return { bound, control: input?.worn?.control };
  };
  const { bound, control } = read(2);
  assert.ok(bound.success, JSON.stringify(bound));
  assert.ok(control && control.topology.masses.length < 9);
  assert.equal(control.shown.length, 9);
  const fine = read(0.1);
  assert.ok(!fine.bound.success);
  assert.equal(fine.bound.errors[0]!.kind, "range");
  assert.equal(fine.control, undefined);

  // Two garments of one outfit in full, and every coarser level of both.
  const layers = stage(
    { origin: { ...zero, y: 1 }, rest: { rest: flat.flatMap(({ x, y }) => [x, y, 0]), mass, indices,
      solver: { stretchCompliance: 0, dihedralCompliance: 0 } } },
    { flat, panels: flat.map(() => "p"), particles: flat.map((_, i) => i), indices, masses: mass, seams: [],
      rims: [{ particles: [0, 1, 2, 5, 8, 7, 6, 3], names: new Array<string>(8).fill("edge") }] },
    { hips: { ...zero, y: 1 } }, ["vest", "coat"], [{ id: "p", grain: { x: 0, y: 1 }, edges: corners.map((from, i) =>
      ({ id: String(i), points: [from, corners[(i + 1) % 4]!], sampled: true, allowance: 0, opening: "edge" })) }]);
  // Each coarser mesh stands off by its spacing in millimetres.
  const solve = ({ domain, worn }: IReplayInput) => {
    const { rest } = domain as IAutoMovieMotionIndexedCloth;
    const row = Float64Array.from(rest, (v, i) => i % 3 === 2 ? v + (worn?.control?.spacing ?? 0) / 1000 : v);
    return { success: true as const, value: { success: true as const, value: {
      approach: [], frames: [row, row, row], forces: [], rims: new Map() } } };
  };
  const dressed = prepareMaterials(layers.reader, ["coat", "vest"].map((layer) => ({ id: layer, points: {}, frame: root,
    soft: { type: "clothFollow" as const, wearer: "person", cloth: { ...fit, layer } } })), ["person"], solve,
  undefined, { model: layers.model, selection: { target: "performance", id: "act" } });
  assert.ok(dressed.success, JSON.stringify(dressed));
  const pairs: [string, string | undefined, number | undefined, number | undefined][] = [];
  const offer = (from: typeof dressed.value, wearer: string, spacings: readonly number[], refusal?: string) =>
    prepareGarmentLevels(from, { wearer, spacings }, { solve, certify(full, coarse) {
      assert.equal(full.worn!.control, undefined);
      pairs.push([coarse.domain.id, coarse.under?.domain.id, coarse.worn!.control!.spacing, coarse.under?.worn!.control!.spacing]);
      const maximum: number = coarse.domain.id === "vest" ? 0.03 : 0.01;
      return { success: true, value: refusal ?? { drift: { mean: 0, p95: 0, maximum }, extension: 0, intersections: 0 } };
    } });
  const levels = offer(dressed.value, "person", [3, 2]);
  assert.ok(levels.success, JSON.stringify(levels));
  // The outfit drifts as far as its worst garment.
  assert.deepEqual(levels.value.map(({ id, drift }) => [id, drift]), [["full", 0], ["2", 0.03], ["3", 0.03]]);
  assert.deepEqual(pairs, [["vest", undefined, 2, undefined], ["coat", "vest", 2, 2], ["vest", undefined, 3, undefined], ["coat", "vest", 3, 3]]);
  assert.deepEqual(Object.keys(levels.value[1]!.certificates), ["vest", "coat"]);
  const depth = (level: number, prop: string): number =>
    levels.value[level]!.performance().soft(prop, { filmSecond: 0.25 }).value![2]!;
  for (const prop of ["vest", "coat"]) for (const [level, spacing] of [0, 2, 3].entries())
    assert.ok(Math.abs(depth(level, prop) - depth(0, prop) - spacing / 1000) < 1e-12);

  const kinds = (result: ReturnType<typeof offer>) => result.success ? [] : result.errors.map(({ kind, segments }) => [kind, ...segments]);
  assert.deepEqual(kinds(offer(dressed.value, "other", [2])), [["reference", "wearer"]]);
  assert.deepEqual(kinds(offer(dressed.value, "person", [2, 0.1])), [["range", "spacings", 1]]);
  assert.deepEqual(kinds(offer(dressed.value, "person", [2], "a hold is lost")), [["range", "spacings", 0]]);
  assert.deepEqual(kinds(offer(levels.value[1]!.performance(), "person", [3])), [["reference", "performance"]]);
});

test("a garment is cut where its declaration says, and shown with the edges that the cut makes", () => {
  const { model, reader } = stage(
    { origin: { ...zero, y: 1 }, rest: { rest: [0, 1, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0], mass: [1, 1, 1, 1], indices: [0, 2, 1, 1, 2, 3],
      solver: { stretchCompliance: 0, dihedralCompliance: 0 } } },
    { flat: [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }], panels: ["p", "p", "p", "p"], particles: [0, 1, 2, 3],
      indices: [0, 2, 1, 1, 2, 3], masses: [1, 1, 1, 1], seams: [], rims: [] },
    { hips: { ...zero, y: 1 } });
  // A blade whose tip goes along X with film time.
  reader.prop = (id, { filmSecond }, site) => {
    assert.equal(id, "sword");
    return { success: true, value: { position: { x: filmSecond, y: site === "tip" ? 1 : 0, z: 0 }, rotation: upright } };
  };
  const points = [{ x: 0, y: 0 }, { x: 1, y: 1 }];
  const play = (cuts: NonNullable<IAutoMovieMotionGarmentFit["cuts"]>) => {
    let input: IReplayInput | undefined;
    const bound = prepareMaterials(reader, [{ id: "coat", points: {}, frame: root,
      soft: { type: "clothFollow" as const, wearer: "person", cloth: { ...fit, cuts } } }], ["person"], (given) => {
      input = given;
      assert.ok(given.worn && given.domain.type === "indexed-cloth");
      // The two triangles part along their common side.
      const { rest } = given.domain;
      const parted = [...rest, ...rest.slice(3, 9)];
      const indices = [0, 2, 1, 4, 5, 3];
      const { topology } = given.worn;
      return { success: true, value: { success: true, value: {
        approach: [], forces: [], rims: new Map(),
        frames: [0, 0, 1].map((y) => Float64Array.from(parted, (v, i) => i >= 9 && i % 3 === 1 ? v - y : v)),
        cut: {
          domain: { ...given.domain, rest: parted, indices, mass: [1, 1, 1, 1, 1, 1] },
          topology: { ...topology, flat: [...topology.flat, topology.flat[1]!, topology.flat[2]!], panels: new Array<string>(6).fill("p"),
            particles: [0, 1, 2, 3, 4, 5], indices, masses: [1, 1, 1, 1, 1, 1] },
        } } } };
    }, undefined, { model, selection: { target: "performance", id: "act" } });
    return { input, bound };
  };
  const { input, bound } = play([
    { type: "line", id: "slit", panel: "p", points, start: 0, end: 0.25 },
    { type: "blade", id: "slash", prop: "sword", from: "guard", to: "tip", start: 0.25, end: 0.5 },
  ]);
  assert.ok(bound.success, JSON.stringify(bound));
  assert.deepEqual(input!.worn!.cuts, [
    { type: "line", id: "slit", panel: "p", points, start: 0, end: 0.25 },
    { type: "blade", id: "slash", edges: [null, [{ x: 0.25, y: 0, z: 0 }, { x: 0.25, y: 1, z: 0 }], [{ x: 0.5, y: 0, z: 0 }, { x: 0.5, y: 1, z: 0 }]] },
  ]);
  const read = bound.value.read({ filmSecond: 0.5 });
  assert.ok(read.success);
  const [effect] = read.value.effects;
  assert.ok(effect?.type === "cloth");
  assert.deepEqual(effect.surface.mesh.indices, [0, 2, 1, 4, 5, 3]);
  assert.equal(effect.surface.mesh.positions.length, 18);
  assert.equal(bound.value.soft("coat", { filmSecond: 0 }).value?.length, 18);

  const twice = play([1, 2].map(() => ({ type: "line", id: "slit", panel: "p", points, start: 0, end: 0.25 }))).bound;
  assert.ok(!twice.success);
  assert.equal(twice.errors[0]!.kind, "duplicate");
  const late = play([{ type: "line", id: "slit", panel: "p", points, start: 0.25, end: 0.75 }]).bound;
  assert.ok(!late.success);
  assert.equal(late.errors[0]!.kind, "range");
});

test("a named edge of the worn cloth is read as a site of its prop, on the cloth that is shown", () => {
  const { model, reader } = stage(
    { origin: { ...zero, y: 1 }, rest: { rest: [0, 1, 0, 1, 1, 0, 0, 0, 0], mass: [1, 1, 1], indices: [0, 2, 1],
      solver: { stretchCompliance: 0, dihedralCompliance: 0 } } },
    { flat: [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 0, y: 0 }], panels: ["p", "p", "p"], particles: [0, 1, 2],
      indices: [0, 2, 1], masses: [1, 1, 1], seams: [], rims: [],
      // The middle of the upper edge, drawn toward -X with its cloth to the left.
      sites: [{ type: "face", id: "edge", particles: [0, 2, 1], weights: [0.5, 0, 0.5],
        side: "outer", normal: "z", along: [0, -1] }] },
    { hips: { ...zero, y: 1 } });
  const upper = (x: number): Float64Array => Float64Array.of(x, 1, 0, x + 1, 1, 0, x, 0, 0);
  const prop = { id: "coat", points: {}, frame: root, soft: { type: "clothFollow" as const, wearer: "person", cloth: fit } };
  const bound = prepareMaterials(reader, [prop], ["person"], () => ({ success: true, value: { success: true, value: {
    // The cloth gathers to one point in the last frame.
    frames: [upper(0), upper(1), new Float64Array(9)], forces: [], rims: new Map() } } }),
  undefined, { model, selection: { target: "performance", id: "act" } });
  assert.ok(bound.success, JSON.stringify(bound));
  const edge = bound.value.prop("coat", { filmSecond: 0.125 }, "edge");
  assert.ok(edge.success);
  assert.deepEqual(edge.value.position, { x: 1, y: 1, z: 0 });
  // X along the edge, Y away from the cloth and Z out of its outer side.
  for (const axis of [{ ...zero, x: 1 }, { ...zero, y: 1 }, { ...zero, z: 1 }])
    assert.ok(V.distance(Q.rotateVector(edge.value.rotation, axis), axis) < 1e-12);
  const aimed = bound.value.aim("person", { kind: "prop", subject: "coat", point: "edge" }, { filmSecond: 0.125 });
  assert.ok(aimed.success);
  assert.deepEqual(aimed.value.point, edge.value.position);
  const folded = bound.value.prop("coat", { filmSecond: 0.5 }, "edge");
  assert.ok(!folded.success);
  assert.match(folded.errors[0]!.reason, /folded to nothing/);
  assert.equal(bound.value.prop("coat", { filmSecond: 0.125 }, "hem").success, false);
});
