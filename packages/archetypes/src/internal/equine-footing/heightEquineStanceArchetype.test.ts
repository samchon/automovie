import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { heightEquineStanceArchetype } from "./heightEquineStanceArchetype";

function bar(geometry: IAutoMovieModelPart["geometry"]): IAutoMovieModelPart {
  return {
    id: "leftForeCannon",
    name: null,
    material: null,
    attachedBone: null,
    geometry,
    transform: null,
  };
}

describe("heightEquineStanceArchetype", (): void => {
  test("reads a capsule's and a cylinder's length", (): void => {
    assert.equal(
      heightEquineStanceArchetype(
        bar({
          type: "primitive",
          shape: { type: "capsule", radius: 0.03, height: 0.25 },
        }),
      ),
      0.25,
    );
    assert.equal(
      heightEquineStanceArchetype(
        bar({
          type: "primitive",
          shape: { type: "cylinder", radius: 0.03, height: 0.375 },
        }),
      ),
      0.375,
    );
  });

  test("refuses a part that is no bar", (): void => {
    assert.throws(
      (): unknown =>
        heightEquineStanceArchetype(
          bar({ type: "primitive", shape: { type: "sphere", radius: 0.1 } }),
        ),
      /not a capsule or cylinder bar/,
    );
  });
});
