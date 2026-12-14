import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTextureReference } from "@automovie/interface";
import { AutoMovieCoreRenderTexture } from "../index";

describe("texture binding", (): void => {
  test(
    "reads the asset identifier from shorthand and explicit bindings",
    (): void => {
      assert.equal(AutoMovieCoreRenderTexture.bindingAsset("wood.png"), "wood.png");
      assert.equal(
        AutoMovieCoreRenderTexture.bindingAsset({
          asset: "brick.png",
          texCoord: 0,
          colorSpace: "srgb",
        }),
        "brick.png",
      );
    },
  );
  test(
    "assigns UV0 and the slot color space to a shorthand binding",
    (): void => {
      for (const colorSpace of ["linear", "srgb"] as const) {
        const expected: IAutoMovieTextureReference = {
          asset: "brick.png",
          texCoord: 0,
          colorSpace,
        };
        const binding: IAutoMovieTextureReference =
          AutoMovieCoreRenderTexture.normalizeBinding("brick.png", colorSpace);
        assert.deepEqual(binding, expected);
        assert.equal(AutoMovieCoreRenderTexture.bindingAsset(binding), "brick.png");
      }
    },
  );
  test(
    "retains the exact explicit reference across a different slot color space",
    (): void => {
      const explicit: IAutoMovieTextureReference = {
        asset: "brick.png",
        texCoord: 0,
        colorSpace: "linear",
        coordinateSource: "source-uv",
      };
      assert.equal(
        AutoMovieCoreRenderTexture.normalizeBinding(explicit, "srgb"),
        explicit,
      );
      assert.equal(AutoMovieCoreRenderTexture.bindingAsset(explicit), "brick.png");
    },
  );
});
