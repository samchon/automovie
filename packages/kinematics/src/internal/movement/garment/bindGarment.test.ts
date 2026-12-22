import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieMotionMovementClothClosure as Closure,
  IAutoMovieMotionMovementClothDressing as Dressing,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../../performance/preparePerformanceReader";
import { type IRetainedProps, retainedPropsOf } from "../../performance/retainedProps";
import { prepareMaterials } from "../../playback/prepareMaterials";
import type { Rigs } from "../../performance/retainedRigs";
import { bindGarment } from "./bindGarment";

type Material = NonNullable<ReturnType<NonNullable<IRetainedProps["materials"]>["get"]>>;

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

function placed(breadth: number, misses: boolean = false, zip: boolean = false, gravity: number = 0): Reader {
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
  }, undefined, { declarations: [{ id: "coat", frame, soft, points: {} }], sites: new Map() }, undefined, rigs);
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
  // A cape that was solved over the coat would keep resting on the coat as it was.
  const materials = retainedPropsOf(staged.value)!.materials as Map<string, Material>;
  const coat = materials.get("coat")!;
  const { indices, rest } = (coat.input.domain as IAutoMovieMotionIndexedCloth);
  materials.set("cape", { input: { ...coat.input, domain: { ...coat.input.domain, id: "cape" } }, below: [{
    id: "coat", indices, thickness: 0.001, start: rest,
    history: { approach: [], frames: [], forces: [], rims: new Map() },
  }] });
  const covered = bindGarment(model, occurrence, movement, staged.value);
  assert.ok(!covered.success);
  assert.match(covered.errors[0]!.reason, /cape/);
});

for (const garment of ["shirt", "trousers"] as const) test(garment + " requires both oriented passages and continuous supports", () => {
  const support = (owner: Dressing.Owner, start: number, end: number): Dressing.ISupport => ({
    owner, start, end, particle: { panel: "R", point: { x: 0, y: 0 } },
    anchor: owner === "wearer" ? { type: "root", entity: "actor" } : { type: "world", transform: frame },
  });
  const passages: Dressing.IPassage[] = [];
  for (const side of ["left", "right"] as const)
    for (const time of [3, 8]) passages.push({
      limb: garment === "shirt" ? `${side}Hand` : `${side}Foot`, opening: side + ".cuff",
      start: time - 1, time, end: time + 1, direction: time === 3 ? "enter" : "remove",
    });
  const movement: Dressing = { type: "clothDressing", item: "coat", garment, topology, passages,
    supports: [support("hanger", 0, 2), support("grip", 1, 6), support("wearer", 5, 7),
      support("grip", 6, 11), support("hanger", 10, 12)] };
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
