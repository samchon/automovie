import assert from "node:assert/strict";

import { nclose, vclose } from "@automovie/config";
import { test } from "vitest";

import { AutoMovieGeometryPhysics } from "../../physics/dynamics/AutoMovieGeometryPhysics";
import { primitiveForm } from "../model-form/primitiveForm";

test("a uniform capsule retains its axial and transverse moments at the sphere limit", (): void => {
  // The unit-radius cylinder holds 3/5 of the mass. Integrating circular slices
  // through both caps gives 121/100 transverse and 23/50 axial for the whole.
  const solid: ReturnType<typeof primitiveForm> = primitiveForm({ type: "capsule", radius: 1, height: 2 });
  assert.ok(nclose(solid.volume, 10 * Math.PI / 3, 1e-14));
  assert.ok(vclose(solid.unit, { x: 1.21, y: 0.46, z: 1.21 }, 1e-14));
  const sphere: AutoMovieGeometryPhysics.ICapsuleMass = AutoMovieGeometryPhysics.capsuleMass(2, 0);
  assert.ok(nclose(sphere.volume, 32 * Math.PI / 3, 1e-14));
  assert.ok(vclose(sphere.inertia, { x: 1.6, y: 1.6, z: 1.6 }, 1e-14));
});

test("only the physical capsule permits a zero cylindrical length", (): void => {
  assert.throws(() => primitiveForm({ type: "capsule", radius: 1, height: 0 }), RangeError);
  assert.throws(() => primitiveForm({ type: "capsule", radius: 1, height: Number.MIN_VALUE }), RangeError);
  assert.throws(() => AutoMovieGeometryPhysics.capsuleMass(1, -1), RangeError);
  assert.throws(() => AutoMovieGeometryPhysics.capsuleMass(0, 1), RangeError);
  assert.throws(() => AutoMovieGeometryPhysics.capsuleMass(Number.MAX_VALUE, 1), RangeError);
});
