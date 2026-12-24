import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieMotionMovementClothClosure as Closure,
  IAutoMovieMotionMovementClothDressing as Dressing,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Garment } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../../performance/preparePerformanceReader";
import { retainedPropsOf } from "../../performance/retainedProps";
import type { IReplayInput } from "../../playback/IReplayInput";
import { prepareMaterials } from "../../playback/prepareMaterials";
import type { Rigs } from "../../performance/retainedRigs";
import { bindGarment } from "./bindGarment";

const occurrence = { root: "wardrobe", path: ["change"], iterations: [1] };
const model = { product(): never { assert.fail("The cut has already been sewn."); } };
const zero = { x: 0, y: 0, z: 0 };
const rotation = { ...zero, w: 1 };
const frame = { position: zero, rotation };
const topology: IAutoMovieGarmentTopology = {
  flat: [0, 1].flatMap(() => [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]),
  panels: ["L", "L", "L", "L", "R", "R", "R", "R"],
  particles: [0, 1, 2, 3, 4, 5, 6, 7],
  masses: [1, 1, 1, 1, 1, 1, 1, 1],
  indices: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7], seams: [],
  rims: ["left", "right"].map((side, i) => ({
    particles: [0, 1, 2, 3].map((j) => 4 * i + j), names: new Array<string>(4).fill(side + ".cuff"),
  })),
};

/** The same cloth as a sewn garment that its wearer's body leaves alone. */
function wear(domain: IAutoMovieMotionIndexedCloth, cuts: NonNullable<Garment.IWorn["cuts"]> = []): IReplayInput {
  const boundaries = Array.from({ length: 13 }, (_, step) => ({ step, capsules: [], anchors: [] }));
  return { domain, boundaries, worn: {
    wearer: "actor", topology, stretch: 0.1, clearance: 0.002, solids: [], approach: [[]],
    frames: boundaries.map(() => []), cuts,
    pattern: { panels: ["L", "R"].map((id) => ({ id, grain: { x: 0, y: 1 }, edges: [] })) },
    // Loose enough for the holds to outweigh what the lips of a cut pull.
    fabric: { id: "sheet", density: 1, thickness: 0.001, warp: 8, weft: 8, shear: 1, bending: 0.0001, damping: 0 },
  } };
}

function placed(
  breadth: number, misses: boolean = false, zip: boolean = false, gravity: number = 0,
  dress?: (domain: IAutoMovieMotionIndexedCloth) => IReplayInput,
): Reader {
  const soft: IAutoMovieMotionIndexedCloth = {
    type: "indexed-cloth", version: 1, units: "meter", id: "coat",
    rest: topology.flat.flatMap(({ x, y }, i) => [i < 4 ? x - 2 : x, y, i < 4 ? -0.004 : 0]),
    mass: [...topology.masses], indices: [...topology.indices],
    solver: { fixedStepDuration: 1, gravity: { ...zero, y: gravity }, drag: 0, iterations: 4,
      referenceSpeed: 1, maxSteps: 12, stretchCompliance: 0.001 },
    anchors: [], states: [], colliders: [], wind: null, selfCollision: false,
  };
  const rigs: Rigs = new Map([["actor", { parents: new Map(), sites: new Map(),
    measures: new Map([["handBreadth", breadth], ["footBreadth", breadth]]) }]]);
  const reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 12 }, ({ filmSecond }) => {
    const bones: IAutoMovieResolvedBone[] = [];
    for (const bone of ["leftHand", "rightHand", "leftFoot", "rightFoot"] as const) {
      const left = bone.startsWith("left");
      const z = (filmSecond <= 5 ? 3 - filmSecond : filmSecond - 8) / 2;
      bones[Index[bone]] = { bone, localRotation: rotation, worldRotation: rotation,
        worldPosition: { x: left ? -1 : 1, y: 1, z: z - (left ? 0.004 : 0) } };
    }
    const frames: Reader.IFrame[] = ["gripLeft", "gripRight"].map((socket, i) => ({
      type: "site", path: [socket], performer: "actor", world: { rotation, scale: { x: 1, y: 1, z: 1 },
        translation: { x: misses ? 1 : 0, y: zip && !i ? Math.min(2, filmSecond) : 0,
          z: i ? 0 : zip ? -0.002 : filmSecond ? 0.01 : -0.012 } },
    }));
    return { success: true, value: { filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
      performers: [{ id: "actor", root: frame, bones, placement: null, frames, polygon: null, motion: null,
        clinical: null, velocity: null, angularVelocity: null, surfaces: [], bindings: [], travel: [], limbs: [],
        layers: [], coverage: null }] } };
  }, undefined, { declarations: [{ id: "coat", frame, soft, points: {} }], sites: new Map(),
    ...(dress && { materials: new Map([["coat", { input: dress(soft), below: [] }]]) }) }, undefined, rigs);
  reader.soft = () => ({ success: true, value: [...soft.rest] });
  return reader;
}

test("the zipper engages teeth as the displayed slider reaches each one", () => {
  const movement: Closure = { type: "clothClosure", garment: "coat", performer: "actor", topology,
    sites: [0, 2].map((y) => ({ id: String(y), left: { panel: "L", point: { x: 2, y } },
      right: { panel: "R", point: { x: 0, y } } })),
    mechanism: { type: "zipper", width: 0.006 },
    strokes: [{ type: "zip", start: 0, end: 2, grip: "left", brace: "right", travel: 2 }] };
  const result = bindGarment(model, occurrence, movement, placed(0.1, false, true));
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const at = result.value.cloth!;
  assert.equal(at(1).positions[5], -0.002);
  assert.equal(at(1).positions[8], -0.004);
  assert.equal(at(2).positions[8], -0.002);
  assert.ok(!bindGarment(model, occurrence, movement, placed(0.1)).success);
});

test("a button joins the two panels only after passage, retaining the balanced join after release", () => {
  const press: Closure.IStroke = { type: "button", start: 0, end: 1, grip: "left", brace: "right",
    id: "button", close: true, aperture: 0.009 };
  const movement: Closure = { type: "clothClosure", garment: "coat", performer: "actor", topology,
    sites: [{ id: "button", left: { panel: "L", point: { x: 2, y: 0 } },
      right: { panel: "R", point: { x: 0, y: 0 } } }],
    mechanism: { type: "buttons", radius: 0.008 }, strokes: [press, { type: "release", start: 1, end: 2 }] };
  const result = bindGarment(model, occurrence, movement, placed(0.1));
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const at = result.value.cloth!;
  assert.equal(at(2).positions[5], -0.002);
  assert.equal(at(12).positions[14], -0.002);
  assert.equal(at(0).positions[14], 0);
  assert.ok(!bindGarment(model, occurrence, movement, placed(0.1, true)).success);
  assert.ok(!bindGarment(model, occurrence, { ...movement, strokes: [{ ...press, aperture: 0.007 }] }, placed(0.1)).success);
});

test("engaging the button pulls both surrounding panels without changing the source or material clock", () => {
  const base = placed(0.1);
  const staged = prepareMaterials(base, retainedPropsOf(base)!.declarations, ["actor"]);
  if (!staged.success) assert.fail(JSON.stringify(staged.errors));
  const movement: Closure = {
    type: "clothClosure", garment: "coat", performer: "actor", topology,
    sites: [{ id: "button", left: { panel: "L", point: { x: 2, y: 0 } },
      right: { panel: "R", point: { x: 0, y: 0 } } }],
    mechanism: { type: "buttons", radius: 0.008 },
    strokes: [{ type: "button", start: 0, end: 0.75, grip: "left", brace: "right",
      id: "button", close: true, aperture: 0.009 }],
  };
  const result = bindGarment(model, occurrence, movement, staged.value);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const at = result.value.cloth!;
  assert.equal(at(1).positions[5], at(1).positions[14]);
  assert.ok(at(1).positions[0]! > -2 && at(1).positions[15]! < 2);
  assert.equal(at(0.75).step, 0);
  assert.equal(at(12).step, 12);
  assert.equal(staged.value.soft("coat", { filmSecond: 1 }).value![5], -0.004);
  // The performance that comes back shows the worked panels, and a button shut between two steps at once.
  const { performance } = result.value;
  assert.ok(performance);
  for (const filmSecond of [0.5, 0.75, 1]) {
    const shown = performance.soft("coat", { filmSecond });
    assert.ok(shown.success);
    assert.deepEqual(shown.value, at(filmSecond).positions);
  }
  const drawn = performance.read({ filmSecond: 1 });
  assert.ok(drawn.success);
  const coats = drawn.value.effects.flatMap((row) => row.type === "cloth" && row.subject === "coat" ? [row.surface] : []);
  assert.equal(coats.length, 1);
  assert.equal(coats[0]!.mesh.positions[5], at(1).positions[5]);
});

const support = (owner: Dressing.Owner, start: number, end: number): Dressing.ISupport => ({
  owner, start, end, particle: { panel: "R", point: { x: 0, y: 0 } },
  anchor: owner === "wearer" ? { type: "root", entity: "actor" } : { type: "world", transform: frame },
});

/** Put the garment on through both cuffs around second 3, and take it off around second 8. */
function change(garment: Dressing["garment"]): Dressing {
  const passages: Dressing.IPassage[] = [];
  for (const side of ["left", "right"] as const)
    for (const time of [3, 8]) passages.push({
      limb: garment === "shirt" ? `${side}Hand` : `${side}Foot`, opening: side + ".cuff",
      start: time - 1, time, end: time + 1, direction: time === 3 ? "enter" : "remove",
    });
  return { type: "clothDressing", item: "coat", garment, topology, passages,
    supports: [support("hanger", 0, 2), support("grip", 1, 6), support("wearer", 5, 7),
      support("grip", 6, 11), support("hanger", 10, 12)] };
}

test("a sewn garment is dressed though the hold gives way to its weight", () => {
  const result = bindGarment(model, occurrence, change("shirt"),
    placed(0.1, false, false, -0.001, (domain) => wear(domain)));
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const heights = [1, 7, 12].map((time) => result.value.cloth!(time).positions[13]!);
  // The hold is a spring, so the cloth hangs beside its anchor, yet within a free fall of one step of it.
  assert.ok(heights.every((y) => y !== 0 && Math.abs(y) < 0.001), JSON.stringify(heights));

  // A grip a millimetre beside the hanger draws the cloth over once the hanger lets go. No load explains that.
  const movement = change("shirt");
  const beside: Dressing.ISupport = { ...support("grip", 1, 6), anchor: {
    type: "world", transform: { ...frame, position: { ...zero, x: 0.001 } },
  } };
  const slipped = bindGarment(model, occurrence, {
    ...movement, supports: [movement.supports[0]!, beside, ...movement.supports.slice(2)],
  }, placed(0.1, false, false, -0.001, (domain) => wear(domain)));
  assert.ok(!slipped.success);
  assert.match(slipped.errors[0]!.reason, /held particle's displacement/);
  assert.equal(slipped.errors[0]!.location?.filmTime, 3);
});

test("only a cut that has opened a cuff before its passage ends keeps a limb out of it", () => {
  const { rest } = retainedPropsOf(placed(0.1))!.declarations[0]!.soft as IAutoMovieMotionIndexedCloth;
  /** Dress in the garment, held by every corner so that a lip cannot carry it off. */
  function dress(points: readonly { x: number; y: number }[], start: number) {
    return bindGarment(model, occurrence, change("shirt"), placed(0.1, false, false, 0, (domain) => wear({
      ...domain, anchors: topology.masses.map((_, particle) => ({
        id: String(particle), particle,
        position: { x: rest[3 * particle]!, y: rest[3 * particle + 1]!, z: rest[3 * particle + 2]! },
      })),
    }, [{ type: "line", id: "slit", panel: "R", points, start, end: start + 1 }])));
  }
  const through = [{ x: 1, y: -0.1 }, { x: 1.5, y: 0.5 }];
  for (const [start, time] of [[0, 2], [5, 7]] as const) {
    const refused = dress(through, start);
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, /cut has opened this cuff/);
    assert.equal(refused.errors[0]!.location?.filmTime, time);
  }
  // After the last passage, or within the cloth and clear of the cuff.
  for (const [points, start] of [[through, 10], [[{ x: 1.5, y: 0.5 }, { x: 0.5, y: 1.5 }], 0]] as const) {
    const dressed = dress(points, start);
    if (!dressed.success) assert.fail(JSON.stringify(dressed.errors));
    assert.ok(dressed.value.cloth!(12).positions.length > rest.length);
  }
});

for (const garment of ["shirt", "trousers"] as const) test(garment + " requires both oriented passages and continuous supports", () => {
  const movement = change(garment);
  const { passages } = movement;
  const result = bindGarment(model, occurrence, movement, placed(0.1));
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.equal(result.value.cloth!(7).step, 7);
  assert.equal(result.value.cloth!(3).step, 3);
  const base = placed(0.1, false, false, -0.001);
  const staged = prepareMaterials(base, retainedPropsOf(base)!.declarations, ["actor"]);
  if (!staged.success) assert.fail(JSON.stringify(staged.errors));
  const dressed = bindGarment(model, occurrence, movement, staged.value);
  if (!dressed.success) assert.fail(JSON.stringify(dressed.errors));
  for (const time of [1, 3, 5, 7, 8, 10, 12]) {
    assert.equal(dressed.value.cloth!(time).positions[13], 0);
    assert.ok(staged.value.soft("coat", { filmSecond: time }).value![13]! < 0);
  }
  const distant = { ...support("grip", 1, 6), anchor: {
    type: "world" as const, transform: { ...frame, position: { ...zero, x: 1 } },
  } };
  assert.ok(!bindGarment(model, occurrence, { ...movement,
    supports: [movement.supports[0]!, distant, ...movement.supports.slice(2)],
  }, staged.value).success);
  assert.ok(!bindGarment(model, occurrence, movement, placed(2.2)).success);
  const slips = placed(0.1);
  const read = slips.soft;
  slips.soft = (id, instant) => {
    const result = read(id, instant);
    if (!result.success || instant.filmSecond !== 5) return result;
    const shifted = [...result.value];
    shifted[12] = 0.001;
    return { success: true, value: shifted };
  };
  const refusal = bindGarment(model, occurrence, movement, slips);
  assert.ok(!refusal.success);
  assert.equal(refusal.errors[0]!.location?.filmTime, 5);
  assert.ok(!bindGarment(model, occurrence, { ...movement, passages: passages.slice(1) }, placed(0.1)).success);
  assert.ok(!bindGarment(model, occurrence, { ...movement, supports: [support("hanger", 0, 1),
    ...movement.supports.slice(1)] }, placed(0.1)).success);
});
