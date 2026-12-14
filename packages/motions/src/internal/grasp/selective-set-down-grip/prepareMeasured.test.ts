import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISelectiveSetDownGripMeasure } from "../ISelectiveSetDownGripMeasure";
import { prepareMeasured } from "./prepareMeasured";

/** A pad and a box touch at the sum of the radius and the face offset. */
test("pinch clearance binds each shape pair before moving either part", (): void => {
  function at(x: number): IAutoMovieRigidTransform {
    return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  }
  let reads: number = 0;
  const pad: IAutoMoviePhysicalShapeSphere = {
    kind: "sphere", id: "pad", material: "skin", radius: 0.01,
    get transform(): IAutoMovieRigidTransform {
      ++reads;
      return at(0);
    },
  };
  const box: IAutoMoviePhysicalShapeBox = {
    kind: "box", id: "item", material: "wood", transform: at(0),
    halfExtents: { x: 0.01, y: 0.01, z: 0.01 },
  };
  const bind: ReturnType<typeof prepareMeasured> = prepareMeasured("right", {
    shape: box, segments: [{ shapes: [pad] }],
  });
  reads = 0;
  for (const x of [0, 0.02, -0.01, 0]) {
    const measure: ISelectiveSetDownGripMeasure = bind([{
      bone: "rightIndexDistal", pose: at(x), shapes: [pad], prepared: undefined,
    }]);
    for (const y of [0.02, -0.01, 0, 0.02])
      assert.equal(measure.clear(box, at(y)), Math.abs(x - y) >= 0.02);
  }
  assert.equal(reads, 0);
});
