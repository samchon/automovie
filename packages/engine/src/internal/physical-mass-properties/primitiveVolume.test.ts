import type { IAutoMoviePrimitiveShape } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { primitiveVolume } from "./primitiveVolume";

describe("primitiveVolume", () => {
  const cases: readonly [IAutoMoviePrimitiveShape, number][] = [
    [{ type: "box", width: 2, height: 3, depth: 4 }, 24],
    [{ type: "sphere", radius: 2 }, (32 * Math.PI) / 3],
    [{ type: "cylinder", radius: 2, height: 3 }, 12 * Math.PI],
    [{ type: "cone", radius: 2, height: 4 }, (16 * Math.PI) / 3],
    // A cylinder of height 3 plus one full sphere of radius 2.
    [{ type: "capsule", radius: 2, height: 3 }, (68 * Math.PI) / 3],
    [{ type: "plane", width: 2, depth: 3 }, 0],
  ];
  for (const [shape, volume] of cases)
    it(`measures the closed-form solid volume of a ${shape.type}`, () => {
      const actual: number = primitiveVolume(shape);
      assert.ok(Math.abs(actual - volume) <= 1e-12, `${actual} vs ${volume}`);
    });
});
