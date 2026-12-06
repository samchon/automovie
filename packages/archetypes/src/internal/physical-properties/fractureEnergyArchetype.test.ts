import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fractureEnergyArchetype } from "./fractureEnergyArchetype";

test("accepts the momentum threshold and reports it when energy falls short", (): void => {
  const momentum: IAutoMovieVector3 = { x: 3, y: 4, z: 0 };
  // Kinetic energy is squared momentum divided by twice the mass: 25 / 4.
  assert.deepEqual(fractureEnergyArchetype(6.25, 2, momentum), { sufficient: true });
  assert.deepEqual(fractureEnergyArchetype(6, 2, momentum), { sufficient: false, minimum: 6.25 });
});

test("reports the least double that suffices, not a rounded neighbour below it", (): void => {
  // p = 1, M = 1.5: 1/3 is not a double, so the least sufficient double is the one just above it.
  const result = fractureEnergyArchetype(0, 1.5, { x: 1, y: 0, z: 0 });
  assert.ok(result.sufficient === false && result.minimum !== null);
  assert.deepEqual(fractureEnergyArchetype(result.minimum, 1.5, { x: 1, y: 0, z: 0 }), { sufficient: true });
  // The double just below it falls short and reports the same least energy.
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, result.minimum);
  view.setBigUint64(0, view.getBigUint64(0) - 1n);
  assert.deepEqual(fractureEnergyArchetype(view.getFloat64(0), 1.5, { x: 1, y: 0, z: 0 }), { sufficient: false, minimum: result.minimum });
});

test("finds no finite energy when the momentum outweighs the largest double", (): void => {
  assert.deepEqual(fractureEnergyArchetype(1, 1e-300, { x: 1e200, y: 0, z: 0 }), { sufficient: false, minimum: null });
});

test("admits rest and requires nonnegative energy and positive fragment mass", (): void => {
  const rest: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  assert.deepEqual(fractureEnergyArchetype(0, 2, rest), { sufficient: true });
  assert.throws(() => fractureEnergyArchetype(1, 0, rest), /positive mass/);
  assert.throws(() => fractureEnergyArchetype(-1, 2, rest), /nonnegative energy/);
});
