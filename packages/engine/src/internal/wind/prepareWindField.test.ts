import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import type { AutoMovieEngineWind } from "../../physics/AutoMovieEngineWind";
import { prepareWindField } from "./prepareWindField";

describe("prepareWindField", () => {
  it("owns a steady mean and returns fresh velocities in any read order", () => {
    const mean = { x: 3, y: 0, z: -4 };
    const field = prepare({ mean, gusts: { ...GUSTS, intensity: 0 } });
    mean.x = 0;
    field.at(POINT, 3).z = 0;

    assert.equal(field.peak, 5);
    assert.deepEqual(field.at({ x: 0, y: 8, z: 2 }, 10), MEAN);
    assert.deepEqual(field.at(POINT, 0), MEAN);
  });

  it("advects seeded gusts at the mean velocity and bounds their speed", () => {
    const north = prepare({ mean: MEAN, gusts: GUSTS });
    const same = prepare({ mean: MEAN, gusts: { ...GUSTS } });
    const south = prepare({ mean: MEAN, gusts: { ...GUSTS, seed: "south" } });
    const initial = north.at(POINT, 0);

    assert.ok(distance(north.at({ x: 15, y: 2, z: -8 }, 1), initial) < 1e-12);
    assert.deepEqual(same.at(POINT, 0), initial);
    assert.ok(distance(south.at(POINT, 0), initial) > 1e-12);
    assert.ok(distance(north.at(POINT, 1), initial) > 1e-12);
    assert.ok(Math.hypot(initial.x, initial.y, initial.z) <= north.peak);
  });

  it("applies square-root shear and keeps calm and uniform fields bounded", () => {
    const sheared = prepare({ mean: MEAN, shear: SHEAR });
    const calm = prepare({ mean: ZERO, shear: SHEAR, gusts: GUSTS });
    const uniform = prepare({ mean: MEAN, shear: { ...SHEAR, exponent: 0 } });

    assert.equal(sheared.peak, Infinity);
    assert.deepEqual(sheared.at(POINT, 0), MEAN);
    assert.deepEqual(sheared.at({ ...POINT, y: 8 }, 2), { x: 6, y: 0, z: -8 });
    for (const y of [0, -2])
      assert.equal(distance(sheared.at({ ...POINT, y }, 1), ZERO), 0);
    assert.equal(calm.peak, 0);
    assert.deepEqual(calm.at(POINT, 0), ZERO);
    assert.equal(uniform.peak, 5);
    assert.deepEqual(uniform.at({ ...POINT, y: 0 }, 0), MEAN);
  });

  it("reports the invalid mean, gust or shear input before sampling", () => {
    const cases: [Partial<IAutoMovieWind>, string][] = [
      [{ mean: { ...ZERO, x: Infinity } }, "mean"],
      [{ gusts: { ...GUSTS, intensity: -1 } }, "gusts.intensity"],
      [{ gusts: { ...GUSTS, length: 0 } }, "gusts.length"],
      [{ shear: { ...SHEAR, height: 0 } }, "shear.height"],
      [{ shear: { ...SHEAR, exponent: -1 } }, "shear.exponent"],
    ];
    for (const [params, axis] of cases) {
      const result = prepareWindField({ mean: MEAN, ...params });
      assert.ok(!result.success);
      assert.equal(result.type, "gusts");
      assert.equal(result.axis, axis);
    }
  });
});

const MEAN: IAutoMovieVector3 = { x: 3, y: 0, z: -4 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const POINT: IAutoMovieVector3 = { x: 12, y: 2, z: -4 };
const GUSTS: IAutoMovieWind.IGusts = { seed: "north", intensity: 0.25, length: 5 };
const SHEAR: IAutoMovieWind.IShear = { height: 2, exponent: 0.5 };

function prepare(wind: IAutoMovieWind): AutoMovieEngineWind.IField {
  const result = prepareWindField(wind);
  assert.ok(result.success);
  return result.value;
}

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
