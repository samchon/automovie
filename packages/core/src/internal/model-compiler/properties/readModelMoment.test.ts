import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { primitiveUnitInertia } from "../../physical-mass-properties/primitiveUnitInertia";
import { combineModelBodies } from "./combineModelBodies";
import { readModelMoment } from "./readModelMoment";

/** A uniform rod of 3 kg, 2 m long up Y from the origin, 0.1 m thick. */
const ROD: Pick<IAutoMovieCompiledModel, "archetype" | "properties"> = (() => {
  const unit: IAutoMovieVector3 = primitiveUnitInertia({
    type: "box",
    width: 0.1,
    height: 2,
    depth: 0.1,
  })!;
  return {
    archetype: "rod",
    properties: combineModelBodies(
      [
        {
          id: "rod",
          mass: 3,
          centerOfMass: { x: 0, y: 1, z: 0 },
          inertia: { x: 3 * unit.x, y: 3 * unit.y, z: 3 * unit.z },
          inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      ],
      3,
    ),
  };
})();

function moment(
  through: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): number {
  const result = readModelMoment(ROD, through, direction);
  assert.ok(result.success);
  return result.value;
}

describe("readModelMoment", () => {
  it("gives a rod swung about its end m l^2 / 3 and its own thickness", () => {
    const expected: number = (3 * 2 ** 2) / 3 + (3 * 0.1 ** 2) / 12;
    assert.ok(
      nclose(
        moment({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }),
        expected,
        1e-12,
      ),
    );
  });

  it("depends on the line only, not on the point or length that states it", () => {
    const a: number = moment({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: -1 });
    const b: number = moment({ x: 3, y: 6, z: 1 }, { x: -4, y: -8, z: 4 });
    assert.ok(nclose(a, b, 1e-12));
  });

  it("is least about the line through the centre of mass", () => {
    const central: number = moment({ x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 });
    const beside: number = moment({ x: 0, y: 1, z: 2 }, { x: 1, y: 1, z: 0 });
    assert.ok(nclose(beside - central, 3 * 2 ** 2, 1e-12));
  });

  it("refuses a line without a direction and a model without mass", () => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const refused = readModelMoment(
      { archetype: "picture", properties: null },
      { x: NaN, y: 0, z: 0 },
      origin,
    );
    assert.ok(!refused.success);
    assert.deepEqual(
      refused.errors.map(({ axis }) => axis),
      ["physics", "through", "direction"],
    );
  });
});
