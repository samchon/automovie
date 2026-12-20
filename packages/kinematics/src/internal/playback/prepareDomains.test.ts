import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  IAutoMovieMotionIndexedCloth,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { prepareMaterials } from "./prepareMaterials";

test("followed cloth keeps the moving world pin, signed load, ordered rim and interpolated garment after binding", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const rotation = { ...zero, w: 1 };
  const frame = { position: zero, rotation };
  const reads: number[] = [];
  const reader: Reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 0.5 }, ({ filmSecond }) => {
    reads.push(filmSecond);
    const bones: IAutoMovieResolvedBone[] = [];
    bones[Index.rightHand] = { bone: "rightHand", localRotation: rotation,
      worldPosition: { ...zero, y: 1 }, worldRotation: rotation };
    return { success: true, value: {
      filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
      performers: [{ id: "wearer", root: { position: { ...zero, x: -filmSecond }, rotation }, bones,
        placement: null, frames: [], polygon: null, motion: null, clinical: null, velocity: null,
        angularVelocity: null, surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null }],
    } };
  });
  const cloth: IAutoMovieMotionIndexedCloth = {
    type: "indexed-cloth", version: 1, units: "meter", id: "panel",
    rest: [0, 1, 0, 1, 1, 0, 0, 0, 0], indices: [0, 1, 2], mass: [1, 1, 1], rims: { edge: 0 },
    solver: { fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 4,
      referenceSpeed: 1, maxSteps: 2, stretchCompliance: 0.001 },
    anchors: [{ id: "corner", particle: 0, position: null,
      binding: { kind: "actor-bone", actor: "wearer", bone: "rightHand", offset: zero } }],
    states: [], colliders: [], wind: null, selfCollision: false,
  };
  const prop = { id: "cape", points: {}, frame, soft: { type: "clothFollow" as const, wearer: "wearer", cloth } };
  const result = prepareMaterials(reader, [prop], ["wearer"]);
  assert.ok(result.success);
  const solved = result.value;
  const garment = solved.garment({ subject: "cape", item: "cape", cut: "cut", material: "wool" });
  assert.ok(garment.success);
  assert.equal(garment.value.sample(0.5)!.surface.mesh.positions[0], -0.5);
  assert.equal(garment.value.sample(0.125)!.surface.mesh.positions[0], -0.125);
  assert.equal(garment.value.sample(0.125)!.support, "wearer");
  assert.equal(solved.softRim("cape", "edge", { filmSecond: 0.25 }).value?.[0]?.x, -0.25);
  assert.ok(solved.softLoad("cape", "wearer", "right", { filmSecond: 0.25 }).value!.x > 0);
  assert.equal(solved.soft("cape", { filmSecond: 0 }).value?.[1], 1);
  assert.equal(solved.soft("cape", { filmSecond: 0.5, side: "right" }).success, false);
  assert.deepEqual(reads, [0, 0.25, 0.5]);
  const effect = solved.read({ filmSecond: 0.125 }).value!.effects[0]!;
  assert.ok(effect.type === "cloth" && effect.surface.mesh.positions[0] === -0.125);
  const missing = prepareMaterials(reader, [prop], ["wearer"], undefined, new Set(["wearer"]));
  assert.ok(!missing.success && missing.value?.soft("cape", { filmSecond: 0 }).success === false);
  const unrelated = prepareMaterials(reader, [prop], ["wearer"], undefined, new Set(["other"]));
  assert.ok(unrelated.success && unrelated.value.soft("cape", { filmSecond: 0 }).success);
  cloth.solver.maxSteps = 1;
  const refused = prepareMaterials(reader, [prop], ["wearer"]);
  assert.ok(!refused.success && refused.value?.read({ filmSecond: 0.25 }).success);
  assert.equal(refused.value.soft("cape", { filmSecond: 0 }).success, false);
});
