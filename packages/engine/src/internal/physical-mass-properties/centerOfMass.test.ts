import type {
  IAutoMovieBody,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { centerOfMass } from "./centerOfMass";

describe("centerOfMass", () => {
  const unit: IAutoMoviePrimitiveShape = { type: "box", width: 1, height: 1, depth: 1 };
  const model: IAutoMovieModel = prop([part("block", unit, point(2, 3, 4))]);
  const body: IAutoMovieBody = {
    mass: 1,
    centerOfMass: point(1),
    friction: 0.5,
    restitution: 0.5,
  };

  it("prefers the authored centre over the geometry", () => {
    assert.deepEqual(centerOfMass({ ...model, body }), point(1));
  });

  it("derives the centre from geometry when the body leaves it null or is absent", () => {
    assert.deepEqual(
      centerOfMass({ ...model, body: { ...body, centerOfMass: null } }),
      point(2, 3, 4),
    );
    assert.deepEqual(centerOfMass(model), point(2, 3, 4));
  });

  it("returns null when neither the body nor the geometry gives a centre", () => {
    const plane: IAutoMovieModel = prop([
      part("plane", { type: "plane", width: 2, depth: 2 }, point()),
    ]);
    assert.equal(centerOfMass(plane), null);
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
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
      scale: point(1, 1, 1),
    },
  };
}
