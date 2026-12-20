import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTextureReference } from "@automovie/interface";

import { normalizeTextureBinding } from "./normalizeTextureBinding";

describe("normalizeTextureBinding", (): void => {
  test("assigns UV0 and the slot color space to a shorthand binding", (): void => {
    for (const colorSpace of ["linear", "srgb"] as const)
      assert.deepEqual(normalizeTextureBinding("brick.png", colorSpace), { asset: "brick.png", texCoord: 0, colorSpace });
  });

  test("returns an explicit reference itself even when the slot's color space differs", (): void => {
    const explicit: IAutoMovieTextureReference = {
      asset: "brick.png",
      texCoord: 0,
      colorSpace: "linear",
      coordinateSource: "source-uv",
    };
    assert.equal(normalizeTextureBinding(explicit, "srgb"), explicit);
  });
});
