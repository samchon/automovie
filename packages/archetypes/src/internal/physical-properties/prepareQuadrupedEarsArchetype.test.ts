import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { layQuadrupedEarsArchetype } from "../quadruped-anatomy/layQuadrupedEarsArchetype";
import { prepareQuadrupedEarsArchetype } from "./prepareQuadrupedEarsArchetype";

const ROUNDING: number = 1e-12;
const HEAD = { poll: { x: 0, y: 1, z: 0 }, nose: { x: 0, y: 1, z: 1 }, headRadius: 0.2 };
const PROFILE = { length: 0.2, width: 0.1, plateThickness: 0.01, direction: { x: 3, y: 4, z: 0 } };

function builder(): AutoMovieArchetypeBuilder<never, never> {
  return new AutoMovieArchetypeBuilder<never, never>({
    name: "ears",
    material: "skin",
    draw: new AutoMovieArchetypeDrawSession<never>("ears", {}, undefined),
  });
}

function emitted(totalShare?: number): AutoMovieArchetype<never, never> {
  const target: AutoMovieArchetypeBuilder<never, never> = builder();
  prepareQuadrupedEarsArchetype(HEAD, 2, PROFILE).emit(target, "#a07050", totalShare);
  return target.build(1);
}

function plate(model: AutoMovieArchetype<never, never>, id: string): IAutoMovieModelPart {
  const found: IAutoMovieModelPart | undefined = model.parts.find((part) => part.id === id);
  assert.ok(found !== undefined, id);
  return found;
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= ROUNDING, JSON.stringify(actual));
}

test("weighs the pair as two plates scaled by the withers", (): void => {
  // At 2 m withers each plate is 0.4 by 0.2 by 0.02 m.
  assert.ok(Math.abs(prepareQuadrupedEarsArchetype(HEAD, 2, PROFILE).volume - 2 * 0.4 * 0.2 * 0.02) <= ROUNDING);
});

test("lays mirrored plates whose length runs along the normalized direction", (): void => {
  const model = emitted();
  const left = plate(model, "leftEar");
  const right = plate(model, "rightEar");
  assert.ok(left.geometry.type === "primitive" && left.geometry.shape.type === "box" && left.transform !== null && right.transform !== null);
  assert.deepEqual([left.geometry.shape.width, left.geometry.shape.height, left.geometry.shape.depth], [0.2, 0.4, 0.02]);
  near(AutoMovieEngineQuaternion.rotateVector(left.transform.rotation, { x: 0, y: 1, z: 0 }), { x: 0.6, y: 0.8, z: 0 });
  near(AutoMovieEngineQuaternion.rotateVector(right.transform.rotation, { x: 0, y: 1, z: 0 }), { x: -0.6, y: 0.8, z: 0 });
  // The root sinks from the hint (0.2, 1.2, 0) toward the poll until its 0.2 by 0.02 m
  // section clears the 0.2 m head; the centre lies half the 0.4 m length beyond it.
  const inset: number = (0.2 - Math.hypot(0.2, 0.02) / 2) / Math.SQRT2;
  near(left.transform.translation, { x: inset + 0.12, y: 1 + inset + 0.16, z: 0 });
  near(right.transform.translation, { x: -inset - 0.12, y: 1 + inset + 0.16, z: 0 });
});

test("refuses a zero direction, a degenerate size and a pair budget that is not positive", (): void => {
  assert.throws(() => prepareQuadrupedEarsArchetype(HEAD, 2, { ...PROFILE, direction: { x: 0, y: 0, z: 0 } }), RangeError);
  assert.throws(() => prepareQuadrupedEarsArchetype(HEAD, 0, PROFILE), /fit in metres/);
  assert.throws(() => prepareQuadrupedEarsArchetype(HEAD, 2, { ...PROFILE, width: 0 }), /fit in metres/);
  assert.throws(() => emitted(0), /representably positive/);
});

test("normalizes a finite direction whose squared length overflows", (): void => {
  const target: AutoMovieArchetypeBuilder<never, never> = builder();
  prepareQuadrupedEarsArchetype(HEAD, 2, { ...PROFILE, direction: { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 } }).emit(target, "#a07050");
  const model = target.build(1);
  const left = plate(model, "leftEar");
  const right = plate(model, "rightEar");
  assert.ok(left.transform !== null && right.transform !== null);
  near(AutoMovieEngineQuaternion.rotateVector(left.transform.rotation, { x: 0, y: 1, z: 0 }), { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 });
  near(AutoMovieEngineQuaternion.rotateVector(right.transform.rotation, { x: 0, y: 1, z: 0 }), { x: -Math.SQRT1_2, y: Math.SQRT1_2, z: 0 });
});

test("refuses a plate size or pair volume that overflows metres before laying either plate", (): void => {
  // Each 2^341 m cube holds exactly 2^1023 m^3, so one plate fits binary64 and the pair does not.
  const target: AutoMovieArchetypeBuilder<never, never> = builder().box("marker", { x: 0.1, y: 0.1, z: 0.1 }, { x: 0, y: 0, z: 0 });
  const before: string = JSON.stringify(target.build(1));
  assert.throws(() => layQuadrupedEarsArchetype(target, HEAD, 2, { ...PROFILE, length: Number.MAX_VALUE }, "#a07050"), /fit in metres/);
  const extent: number = 2 ** 341;
  assert.throws(() => layQuadrupedEarsArchetype(target, HEAD, 1, { ...PROFILE, length: extent, width: extent, plateThickness: extent }, "#a07050"), /ear pair/);
  assert.equal(JSON.stringify(target.build(1)), before);
});
