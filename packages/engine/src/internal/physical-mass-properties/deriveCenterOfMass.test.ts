import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { deriveCenterOfMass } from "./deriveCenterOfMass";

describe("deriveCenterOfMass", () => {
  const unit: IAutoMoviePrimitiveShape = { type: "box", width: 1, height: 1, depth: 1 };

  it("weights centroids by volume whether the size is in the shape or the scale", () => {
    // A unit cube at 0 and a cube of volume 8 at x = 3 weigh in at (0 + 8·3) / 9.
    for (const large of [
      part("large", unit, point(3), 2),
      part("large", { type: "box", width: 2, height: 2, depth: 2 }, point(3)),
    ]) {
      const derived = deriveCenterOfMass(prop([part("small", unit, point()), large]));
      assert.ok(derived);
      vector(derived, point(8 / 3));
    }
  });

  it("offsets a cone by its own centroid", () => {
    const cone: IAutoMoviePrimitiveShape = { type: "cone", radius: 1, height: 4 };
    const derived = deriveCenterOfMass(prop([part("cone", cone, point(0, 5))]));
    assert.ok(derived);
    vector(derived, point(0, 6));
  });

  it("returns null for geometry without volume", () => {
    const plane: IAutoMovieModel = prop([
      part("plane", { type: "plane", width: 2, depth: 2 }, point()),
    ]);
    const mesh: IAutoMovieModel = prop([
      {
        ...plane.parts[0]!,
        geometry: {
          type: "mesh",
          mesh: { positions: [0, 0, 0], normals: null, uvs: null, indices: null, skin: null },
        },
      },
    ]);
    assert.equal(deriveCenterOfMass(plane), null);
    assert.equal(deriveCenterOfMass(mesh), null);
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-12, `${key}: ${actual[key]}`);
}

function prop(parts: IAutoMovieModelPart[]): IAutoMovieModel {
  return {
    id: "prop",
    name: null,
    origin: "generated",
    parts,
    body: null,
    skeleton: null,
    materials: [],
    asset: null,
  };
}

function part(
  id: string,
  shape: IAutoMoviePrimitiveShape,
  translation: IAutoMovieVector3,
  scale = 1,
): IAutoMovieModelPart {
  return {
    id,
    name: null,
    material: null,
    attachedBone: null,
    geometry: { type: "primitive", shape },
    transform: {
      translation,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: point(scale, scale, scale),
    },
  };
}
