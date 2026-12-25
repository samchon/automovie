import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { identity } from "../rigid-transforms/transform/identity";
import { modelCrossings } from "./modelCrossings";

function boxPart(
  id: string,
  tx: number,
  ty: number,
  tz: number,
  width: number,
  height: number,
  depth: number,
): IAutoMovieModelPart {
  return {
    id,
    name: id,
    material: null,
    attachedBone: null,
    geometry: {
      type: "primitive",
      shape: { type: "box", width, height, depth },
    },
    transform: {
      ...identity(),
      translation: { x: tx, y: ty, z: tz },
    },
  };
}

function readMesh(part: IAutoMovieModelPart): IAutoMovieMesh {
  return realizeGeometry(part.geometry, "complete").mesh;
}

describe("modelCrossings coplanar seam handling", (): void => {
  test("resolves a vertical segment lying on the shared seam between two adjacent prisms without throwing or double-counting", (): void => {
    const left: IAutoMovieModelPart = boxPart("left", -0.5, 0, 0, 1, 0.04, 1);
    const right: IAutoMovieModelPart = boxPart("right", 0.5, 0, 0, 1, 0.04, 1);
    const top = { x: 0, y: 0.1, z: 0 };
    const bottom = { x: 0, y: -0.1, z: 0 };

    const down: number = modelCrossings([left, right], readMesh, top, bottom);
    const up: number = modelCrossings([left, right], readMesh, bottom, top);
    assert.equal(down, 2);
    assert.equal(up, 2);
  });

  test("resolves a symmetry-plane segment entering a solid along a shared interior wall", (): void => {
    const left: IAutoMovieModelPart = boxPart("left", -0.5, 0, 0, 1, 1, 1);
    const right: IAutoMovieModelPart = boxPart("right", 0.5, 0, 0, 1, 1, 1);
    const outside = { x: 0, y: 0, z: -1 };
    const inside = { x: 0, y: 0, z: 0 };

    assert.equal(modelCrossings([left, right], readMesh, outside, inside), 1);
    assert.equal(modelCrossings([left, right], readMesh, inside, outside), 1);
  });

  test("still rejects zero-length segments", (): void => {
    const cube: IAutoMovieModelPart = boxPart("cube", 0, 0, 0, 1, 1, 1);
    const point = { x: 0, y: 0, z: 0 };
    assert.throws(
      () => modelCrossings([cube], readMesh, point, point),
      /Crossings require a nonzero segment/,
    );
  });
});
