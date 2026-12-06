import {
  AutoMovieEnginePicture,
  AutoMovieEngineRenderTarget,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";
import { createHash } from "node:crypto";

/**
 * SHA-256 uses the exact UTF-8 text or byte view supplied by the caller.
 *
 * Scenarios:
 *
 * 1. The empty string is e3b0c442 98fc1c14 9afbf4c8 996fb924 27ae41e4 649b934c
 *    a495991b 7852b855.
 * 2. "abc" is ba7816bf 8f01cfea 414140de 5dae2223 b00361a3 96177a9c b410ff61
 *    f20015ad.
 * 3. An unaligned byte view spans a full block and a two-block padded tail,
 *    excluding the backing buffer's leading and trailing bytes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers the empty and abc text vectors and the block boundaries of an offset byte view.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public text and byte digest operations and compares their prefixed hashes.
 * @evidence contracts/development/testing.md#independent-expectations The standard empty and abc vectors and Node's SHA-256 implementation provide independent expected hashes.
 */
export function test_engine_render_digest(): void {
  TestValidator.equals(
    "FIPS vectors",
    [
      AutoMovieEngineRenderTarget.autoMovieRenderDigest(""),
      AutoMovieEngineRenderTarget.autoMovieRenderDigest("abc"),
    ],
    [
      "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    ],
  );
  const storage: Uint8Array = Uint8Array.from(
    { length: 122 },
    (_: unknown, index: number): number => (index * 29) & 0xff,
  );
  const view: Uint8Array = storage.subarray(1, 121);
  TestValidator.equals(
    "offset byte view",
    AutoMovieEnginePicture.digestAutoMovieBytes(view),
    `sha256:${createHash("sha256").update(view).digest("hex")}`,
  );
}
