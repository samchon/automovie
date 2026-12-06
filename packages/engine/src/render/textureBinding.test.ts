import type { IAutoMovieTextureReference } from "@automovie/interface";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineRenderTexture } from "../index";

describe("texture binding", (): void => {
  test(
    "reads the asset identifier from shorthand and explicit bindings",
    (): void => {
      assert.equal(AutoMovieEngineRenderTexture.bindingAsset("wood.png"), "wood.png");
      assert.equal(
        AutoMovieEngineRenderTexture.bindingAsset({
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
          AutoMovieEngineRenderTexture.normalizeBinding("brick.png", colorSpace);
        assert.deepEqual(binding, expected);
        assert.equal(AutoMovieEngineRenderTexture.bindingAsset(binding), "brick.png");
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
        AutoMovieEngineRenderTexture.normalizeBinding(explicit, "srgb"),
        explicit,
      );
      assert.equal(AutoMovieEngineRenderTexture.bindingAsset(explicit), "brick.png");
    },
  );
});
