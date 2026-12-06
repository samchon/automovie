import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { validateCurlChain } from "./validateCurlChain";

const BASE = { material: "skin", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };

describe("validateCurlChain", () => {
  test("admits positive dimensions and a capsule of zero half length", () => {
    const shapes: IAutoMoviePhysicalShape[] = [
      { ...BASE, id: "ball", kind: "sphere", radius: 0.01 },
      { ...BASE, id: "pad", kind: "capsule", radius: 0.01, halfLength: 0 },
      { ...BASE, id: "nail", kind: "box", halfExtents: { x: 0.01, y: 0.002, z: 0.01 } },
    ];
    for (const shape of shapes) validateCurlChain(shape);
  });

  test("refuses a non-positive dimension, naming the collider", () => {
    const shapes: IAutoMoviePhysicalShape[] = [
      { ...BASE, id: "ball", kind: "sphere", radius: 0 },
      { ...BASE, id: "pad", kind: "capsule", radius: 0.01, halfLength: -0.001 },
      { ...BASE, id: "nail", kind: "box", halfExtents: { x: 0.01, y: 0, z: 0.01 } },
    ];
    for (const shape of shapes) assert.throws((): void => validateCurlChain(shape), new RegExp(`A collider ${shape.id} has non-positive dimensions`));
  });
});
