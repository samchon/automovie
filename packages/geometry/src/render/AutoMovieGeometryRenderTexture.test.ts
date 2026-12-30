import type { IAutoMovieTextureReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryRenderTexture } from "./AutoMovieGeometryRenderTexture";

describe("AutoMovieGeometryRenderTexture", (): void => {
  test("bindingAsset reads bare string ids and structured texture references identically", (): void => {
    assert.equal(AutoMovieGeometryRenderTexture.bindingAsset("tex/wood"), "tex/wood");
    const ref: IAutoMovieTextureReference = {
      asset: "tex/wood",
      texCoord: 1,
      colorSpace: "linear",
    };
    assert.equal(AutoMovieGeometryRenderTexture.bindingAsset(ref), "tex/wood");
  });

  test("normalizeBinding wraps bare ids with slot colorSpace and texCoord 0 while returning structured references by identity", (): void => {
    assert.deepEqual(AutoMovieGeometryRenderTexture.normalizeBinding("tex/albedo", "srgb"), {
      asset: "tex/albedo",
      texCoord: 0,
      colorSpace: "srgb",
    });
    assert.deepEqual(AutoMovieGeometryRenderTexture.normalizeBinding("tex/rough", "linear"), {
      asset: "tex/rough",
      texCoord: 0,
      colorSpace: "linear",
    });
    const structured: IAutoMovieTextureReference = {
      asset: "tex/custom",
      texCoord: 2,
      colorSpace: "linear",
    };
    assert.equal(
      AutoMovieGeometryRenderTexture.normalizeBinding(structured, "srgb"),
      structured,
    );
  });

  test("autoMovieSurfaceFeedWidth computes rounded aspect width and floors thin slivers at 1 pixel", (): void => {
    assert.equal(
      AutoMovieGeometryRenderTexture.autoMovieSurfaceFeedWidth(
        { pixels: 100, width: 0.5, height: 0.5 },
        4,
        2,
      ),
      200,
    );
    assert.equal(
      AutoMovieGeometryRenderTexture.autoMovieSurfaceFeedWidth(
        { pixels: 100, width: 1, height: 1 },
        1,
        1,
      ),
      100,
    );
    assert.equal(
      AutoMovieGeometryRenderTexture.autoMovieSurfaceFeedWidth(
        { pixels: 10, width: 0.001, height: 1 },
        1,
        10,
      ),
      1,
    );
  });
});
