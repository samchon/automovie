import type { IAutoMovieModelDraw, IAutoMovieModelLaw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { primitiveForm } from "../model-form/primitiveForm";
import { drawModel } from "./drawModel";

const diameter: IAutoMovieModelLaw = {
  source: "Sphere.specificGravityDiameter",
  inputs: [{ variable: "specificGravity", dimension: "gravity" }, { variable: "mass", dimension: "sampleMass" }],
};
const sphere: IAutoMovieModelDraw = {
  family: "sphere", units: { sampleMass: "kg", gravity: "", diameter: "m" }, laws: { diameter },
};

test("a solid sphere built at the resolved diameter recovers the supplied mass", (): void => {
  for (const sampleMass of [0.5, 1]) for (const gravity of [1, 2.6, 2.72]) {
    const result: ReturnType<typeof drawModel> = drawModel({ ...sphere, fixed: { sampleMass, gravity } });
    assert.ok(result.success);
    const radius: number = result.value.dimensions.diameter! / 2;
    const volume: number = primitiveForm({ type: "sphere", radius }).volume;
    // Allow for rounding of the cube roots and the forward volume integral.
    assert.ok(Math.abs(volume * (1000 * gravity) / sampleMass - 1) <= 16 * Number.EPSILON);
  }
});

test("a sphere diameter remains representable when its volume would overflow or underflow", (): void => {
  const reference: ReturnType<typeof drawModel> = drawModel({ ...sphere, fixed: { sampleMass: 1, gravity: 1 } });
  assert.ok(reference.success);
  // Scaling mass and gravity in opposite directions by 2^600 scales diameter by 2^400.
  for (const sign of [-1, 1]) {
    const result: ReturnType<typeof drawModel> = drawModel({
      ...sphere, fixed: { sampleMass: 2 ** (600 * sign), gravity: 2 ** (-600 * sign) },
    });
    assert.ok(result.success);
    const expected: number = reference.value.dimensions.diameter! * 2 ** (400 * sign);
    assert.ok(Math.abs(result.value.dimensions.diameter! / expected - 1) <= Number.EPSILON);
  }
});

test("a sphere needs distinct mass and specific gravity roles with positive quantities in the correct units", (): void => {
  const trial: IAutoMovieModelDraw = { ...sphere, fixed: { sampleMass: 1, gravity: 1 } };
  const [gravity, mass] = diameter.inputs;
  for (const inputs of [[mass!], [gravity!, gravity!], [mass!, gravity!, mass!],
    [mass!, { variable: "density", dimension: "gravity" }]]) {
    const result: ReturnType<typeof drawModel> = drawModel({ ...trial, laws: { diameter: { ...diameter, inputs } } });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((error) => error.segments), [["laws", "diameter"]]);
  }
  for (const value of [0, -1]) {
    assert.ok(!drawModel({ ...trial, fixed: { sampleMass: value, gravity: 1 } }).success);
    assert.ok(!drawModel({ ...trial, fixed: { sampleMass: 1, gravity: value } }).success);
  }
  assert.ok(!drawModel({ ...trial, units: { ...trial.units, sampleMass: "N" } }).success);
  assert.ok(!drawModel({ ...trial, units: { ...trial.units, gravity: "kg" } }).success);
  assert.ok(!drawModel({ ...trial, units: { ...trial.units, diameter: "m2" } }).success);
});
