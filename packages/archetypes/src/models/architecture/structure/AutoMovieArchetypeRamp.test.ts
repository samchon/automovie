import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeRamp } from "./AutoMovieArchetypeRamp";

// An ADA 405.2 steepest ramp, 1:12, rising 0.6 m over a 7.2 m run.
const RAMP: AutoMovieArchetypeRamp.IParams = { slope: 1 / 12, rise: 0.6, width: 1, mass: 300 };
const RUN: number = 0.6 * 12;

type Ramp = Extract<ReturnType<typeof AutoMovieArchetypeRamp.create>, { success: true }>["value"];

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

/** Every corner of a box part, placed by its transform. */
function corners(ramp: Ramp, id: string): IAutoMovieVector3[] {
  const part = ramp.parts.find((candidate) => candidate.id === id);
  assert.ok(part?.transform && part.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { transform } = part;
  const { width, height, depth } = part.geometry.shape;
  const out: IAutoMovieVector3[] = [];
  for (const x of [-width / 2, width / 2])
    for (const y of [-height / 2, height / 2])
      for (const z of [-depth / 2, depth / 2]) {
        const r: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(transform.rotation, { x, y, z });
        out.push({ x: r.x + transform.translation.x, y: r.y + transform.translation.y, z: r.z + transform.translation.z });
      }
  return out;
}

test("lays the slope contact mid-incline, its normal square to the rise over the run", (): void => {
  const ramp = requireArchetypeFixture(AutoMovieArchetypeRamp.create(RAMP));
  const slope = ramp.affordance("slope");
  near(slope.frame.translation, { x: 0, y: 0.3, z: RUN / 2 });
  const length: number = Math.hypot(RUN, 0.6);
  near(AutoMovieGeometryQuaternion.rotateVector(slope.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: RUN / length, z: -0.6 / length });
  near(ramp.affordance("top").frame.translation, { x: 0, y: 0.6, z: RUN });
});

test("keeps the incline's upper face in the slope", (): void => {
  const ramp = requireArchetypeFixture(AutoMovieArchetypeRamp.create(RAMP));
  // The four upper corners lie in the plane y = slope * z; the other four sit a slab below it.
  const offsets: number[] = corners(ramp, "incline")
    .map(({ y, z }) => y - z / 12)
    .sort((a, b) => b - a);
  for (const offset of offsets.slice(0, 4)) assert.ok(Math.abs(offset) <= 1e-12, `${offset}`);
});

test("stands the landing on the floor at the top of the run, level with the rise", (): void => {
  const ramp = requireArchetypeFixture(AutoMovieArchetypeRamp.create(RAMP));
  const landing: IAutoMovieVector3[] = corners(ramp, "landing");
  assert.ok(Math.abs(Math.min(...landing.map(({ y }) => y))) <= 1e-12);
  assert.ok(Math.abs(Math.max(...landing.map(({ y }) => y)) - 0.6) <= 1e-12);
  const near0: number = Math.min(...landing.map(({ z }) => z));
  const far: number = Math.max(...landing.map(({ z }) => z));
  assert.ok(Math.abs(near0 - RUN) <= 1e-12);
  // ADA 405.7.3: a landing 60 in (1525 mm) long.
  assert.ok(Math.abs(far - near0 - 1.525) <= 1e-12, `${far - near0}`);
  near(ramp.affordance("landing").frame.translation, { x: 0, y: 0.6, z: (near0 + far) / 2 });
});
