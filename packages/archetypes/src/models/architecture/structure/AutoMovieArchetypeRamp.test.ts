import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelPublication,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeRamp } from "./AutoMovieArchetypeRamp";

// An ADA 405.2 steepest ramp, 1:12, rising 0.6 m over a 7.2 m run.
const RAMP: AutoMovieArchetypeRamp.IParams = {
  location: {
    file: "src/models/architecture/structure/AutoMovieArchetypeRamp.test.ts",
    line: 16,
    column: 1,
  },
  slope: 1 / 12,
  rise: 0.6,
  width: 1,
  mass: 300,
};
const RUN: number = 0.6 * 12;

type Ramp = IAutoMovieModelPublication.IRest;

function build(params: AutoMovieArchetypeRamp.IParams = RAMP): Ramp {
  return requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeRamp.create(params)),
  ).model;
}

function site(ramp: Ramp, id: string): IAutoMovieAffordance {
  const found = ramp.affordances.find((candidate) => candidate.id === id);
  assert.ok(found, id);
  return found;
}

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
  const ramp = build();
  const slope = site(ramp, "slope");
  near(slope.frame.translation, { x: 0, y: 0.3, z: RUN / 2 });
  const length: number = Math.hypot(RUN, 0.6);
  assert.ok(Math.abs((ramp.dimensions.run ?? NaN) - RUN) <= 1e-12);
  assert.ok(Math.abs((ramp.dimensions.length ?? NaN) - length) <= 1e-12);
  near(AutoMovieGeometryQuaternion.rotateVector(slope.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: RUN / length, z: -0.6 / length });
  near(site(ramp, "top").frame.translation, { x: 0, y: 0.6, z: RUN });
});

test("keeps the incline's upper face in the slope", (): void => {
  const ramp = build();
  // The four upper corners lie in the plane y = slope * z; the other four sit a slab below it.
  const offsets: number[] = corners(ramp, "incline")
    .map(({ y, z }) => y - z / 12)
    .sort((a, b) => b - a);
  for (const offset of offsets.slice(0, 4)) assert.ok(Math.abs(offset) <= 1e-12, `${offset}`);
});

test("stands the landing on the floor at the top of the run, level with the rise", (): void => {
  const ramp = build();
  const landing: IAutoMovieVector3[] = corners(ramp, "landing");
  assert.ok(Math.abs(Math.min(...landing.map(({ y }) => y))) <= 1e-12);
  assert.ok(Math.abs(Math.max(...landing.map(({ y }) => y)) - 0.6) <= 1e-12);
  const near0: number = Math.min(...landing.map(({ z }) => z));
  const far: number = Math.max(...landing.map(({ z }) => z));
  assert.ok(Math.abs(near0 - RUN) <= 1e-12);
  // ADA 405.7.3: a landing 60 in (1525 mm) long.
  assert.ok(Math.abs(far - near0 - 1.525) <= 1e-12, `${far - near0}`);
  near(site(ramp, "landing").frame.translation, { x: 0, y: 0.6, z: (near0 + far) / 2 });
});

test("refuses a clear width below ADA 405.5's 915 mm minimum or nonpositive mass", (): void => {
  const narrow = compiler.model.compile(
    AutoMovieArchetypeRamp.create({ ...RAMP, width: 0.9 }),
  );
  assert.equal(narrow.success, false);
  const widthFinding = narrow.errors.find((error) => error.segments.at(-1) === "width");
  assert.ok(widthFinding);
  assert.deepEqual(widthFinding.feasible, { kind: "range", minimum: 0.915, maximum: null, unit: "m" });

  const zeroMass = compiler.model.compile(
    AutoMovieArchetypeRamp.create({ ...RAMP, mass: 0 }),
  );
  assert.equal(zeroMass.success, false);
  assert.ok(zeroMass.errors.some((error) => error.segments.at(-1) === "mass"));
});
