import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameInputsTransform } from "./sameInputsTransform";

const TRANSFORM: IAutoMovieTransform = {
  translation: { x: 1, y: 0, z: -2 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

test("matches a transform with the same translation, rotation and scale", () => {
  assert.equal(
    sameInputsTransform(TRANSFORM, {
      translation: { ...TRANSFORM.translation },
      rotation: { ...TRANSFORM.rotation },
      scale: { ...TRANSFORM.scale },
    }),
    true,
  );
});

test("tells apart a transform by any one of its three parts", () => {
  assert.equal(sameInputsTransform(TRANSFORM, { ...TRANSFORM, translation: { x: 1, y: 0.1, z: -2 } }), false);
  assert.equal(sameInputsTransform(TRANSFORM, { ...TRANSFORM, rotation: { x: 0, y: 0, z: 0, w: -1 } }), false);
  assert.equal(sameInputsTransform(TRANSFORM, { ...TRANSFORM, scale: { x: 1, y: 2, z: 1 } }), false);
});
