import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineRenderTexture } from "../index";

test("measureTextureStorage is the bytes of a texture", (): void => {
  assert.deepEqual(
    [
      AutoMovieEngineRenderTexture.measureAutoMovieTextureStorage({
        width: 4,
        height: 4,
        bytesPerTexel: 4,
        mipmapped: false,
      }),
      AutoMovieEngineRenderTexture.measureAutoMovieTextureStorage({
        width: 4,
        height: 4,
        bytesPerTexel: 4,
        mipmapped: true,
      }),
      AutoMovieEngineRenderTexture.measureAutoMovieTextureStorage({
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
      AutoMovieEngineRenderTexture.measureAutoMovieTextureStorage({
        width: 0,
        height: 4,
        bytesPerTexel: 4,
        mipmapped: false,
      }),
      AutoMovieEngineRenderTexture.measureAutoMovieTextureStorage({
        width: 4,
        height: 4,
        bytesPerTexel: null,
        mipmapped: false,
      }),
      AutoMovieEngineRenderTexture.measureAutoMovieTextureStorage({
        width: 4,
        height: 4,
        bytesPerTexel: 0,
        mipmapped: false,
      }),
      AutoMovieEngineRenderTexture.measureAutoMovieTextureStorage({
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
