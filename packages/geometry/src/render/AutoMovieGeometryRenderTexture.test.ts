import { AutoMovieGeometryRenderTexture } from "./AutoMovieGeometryRenderTexture";
import assert from "node:assert/strict";
import { test } from "vitest";

test("measureTextureStorage is the bytes of a texture", (): void => {
  assert.deepEqual(
    [
      AutoMovieGeometryRenderTexture.measureAutoMovieTextureStorage({
        width: 4,
        height: 4,
        bytesPerTexel: 4,
        mipmapped: false,
      }),
      AutoMovieGeometryRenderTexture.measureAutoMovieTextureStorage({
        width: 4,
        height: 4,
        bytesPerTexel: 4,
        mipmapped: true,
      }),
      AutoMovieGeometryRenderTexture.measureAutoMovieTextureStorage({
        width: 4,
        height: 1,
        bytesPerTexel: 4,
        mipmapped: true,
      }),
    ],
    [64, 84, 28],
    "a plain texture and its chain",
  );
  assert.deepEqual(
    [
      AutoMovieGeometryRenderTexture.measureAutoMovieTextureStorage({
        width: 0,
        height: 4,
        bytesPerTexel: 4,
        mipmapped: false,
      }),
      AutoMovieGeometryRenderTexture.measureAutoMovieTextureStorage({
        width: 4,
        height: 4,
        bytesPerTexel: null,
        mipmapped: false,
      }),
      AutoMovieGeometryRenderTexture.measureAutoMovieTextureStorage({
        width: 4,
        height: 4,
        bytesPerTexel: 0,
        mipmapped: false,
      }),
      AutoMovieGeometryRenderTexture.measureAutoMovieTextureStorage({
        width: 2 ** 30,
        height: 2 ** 30,
        bytesPerTexel: 16,
        mipmapped: false,
      }),
    ],
    [null, null, null, null],
    "unrepresentable sizes",
  );
});
