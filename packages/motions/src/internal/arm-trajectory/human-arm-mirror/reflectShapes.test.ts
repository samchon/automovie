import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { reflectShapes } from "./reflectShapes";

const SPHERE: IAutoMoviePhysicalShape = {
  id: "s",
  material: "skin",
  kind: "sphere",
  radius: 0.05,
  transform: { position: { x: 0.2, y: 0.1, z: -0.3 }, rotation: { x: 0.1, y: 0.2, z: 0.3, w: 0.927 } },
};

describe("reflectShapes", () => {
  test("reflects each shape's frame and keeps its own data", () => {
    assert.deepStrictEqual(reflectShapes([SPHERE]), [
      {
        ...SPHERE,
        transform: { position: { x: -0.2, y: 0.1, z: -0.3 }, rotation: { x: 0.1, y: -0.2, z: -0.3, w: 0.927 } },
      },
    ]);
  });

  test("reflects a hull's points with its frame", () => {
    const [out] = reflectShapes([
      { id: "h", material: "m", kind: "hull", transform: SPHERE.transform, points: [{ x: 1, y: 2, z: 3 }] },
    ]);
    assert.deepStrictEqual(out!.kind === "hull" ? out!.points : undefined, [{ x: -1, y: 2, z: 3 }]);
  });

  test("is its own inverse", () => {
    assert.deepStrictEqual(reflectShapes(reflectShapes([SPHERE])), [SPHERE]);
  });
});
