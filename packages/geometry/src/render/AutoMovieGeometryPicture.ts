import type { IAutoMovieEncodePng } from "@automovie/interface";

import { digestSha256Bytes } from "../internal/picture-encoding/digestSha256Bytes";
import { encodePng } from "../internal/picture-encoding/encodePng";
import { isRawSha256 as isRawSha256Digest } from "../internal/picture-encoding/isRawSha256";
import { encodeUtf8Bytes } from "../internal/render-id-encoding/encodeUtf8Bytes";

/** Public operations for Auto Movie Engine Picture. */
export namespace AutoMovieGeometryPicture {
  /**
   * Admit a raw SHA-256 file digest: exactly 64 lowercase hexadecimal digits.
   *
   * Stored file digests, such as a delivery's `source.sha256`, omit the
   * `sha256:` scheme that content identities carry. Uppercase, prefixed and
   * non-string values are refused, so one digest has one spelling. Use
   * `AutoMovieGeometrySha256DigestPattern` for prefixed content identities.
   */
  export function isRawSha256(value: unknown): value is string {
    return isRawSha256Digest(value);
  }

  /**
   * SHA-256 (FIPS 180-4) of a byte sequence, as `sha256:` and lowercase
   * hexadecimal, in synchronous pure TypeScript.
   *
   * The engine runs in the viewer's browser bundle as well as in Node, so it
   * cannot reach `node:crypto`, and `SubtleCrypto` is asynchronous and absent
   * outside a secure context. The transform is therefore written out with
   * 32-bit integer arithmetic normalized by `>>> 0`, so every platform produces
   * the digest `createHash("sha256")` produces for the same bytes. Whole blocks
   * are read straight from the input; only the final one or two padded blocks
   * are copied.
   *
   * @param bytes The bytes to digest; only read.
   * @returns `sha256:` followed by 64 lowercase hexadecimal digits.
   */
  export function digestAutoMovieBytes(bytes: Uint8Array): string {
    return digestSha256Bytes(bytes);
  }

  /**
   * Encode raw 8-bit pixels as a PNG file in the padded base64 an
   * `IAutoMovieImage` carries, for an image code generates together with a
   * model.
   *
   * The file is a signature, `IHDR`, one `IDAT` and `IEND` (PNG, W3C second
   * edition, sections 5, 11.2): bit depth 8, non-interlaced, colour type 0, 4,
   * 2 or 6 for one to four channels, which is the subset engine admission and
   * the viewer decode. Each scanline takes filter type 0, and the zlib stream
   * (RFC 1950) holds the filtered bytes in stored deflate blocks of at most
   * 65,535 bytes (RFC 1951 section 3.2.4), with the Adler-32 of the
   * uncompressed data; each chunk ends in the CRC-32 of its type and data.
   * Stored blocks keep the encoder a few lines and the output a pure function
   * of the pixels, at the cost of no compression: the file is the raw size plus
   * about 0.1 percent. Base64 follows RFC 4648 section 4 without `Buffer` or
   * `btoa`, so the bytes are the same in Node and every browser.
   *
   * @param props.width Image width in pixels, a positive integer
   * @param props.height Image height in pixels, a positive integer
   * @param props.channels Samples per pixel: 1 grey, 2 grey and alpha, 3 RGB, 4
   *   RGBA
   * @param props.pixels Row-major samples, the first row first, `width * height
   *   * channels` bytes; only read
   * @returns Padded base64 of the PNG file, without a `data:` prefix
   * @throws {Error} When a dimension is not a positive integer, the channel
   *   count is not 1 to 4, or the pixel buffer has the wrong length
   */
  export function encodeAutoMoviePng(
    props: IAutoMovieEncodePng.IProps,
  ): string {
    return encodePng(props);
  }

  /** Encode a string to UTF-8, replacing lone surrogates with U+FFFD. */
  export function utf8Bytes(text: string): number[] {
    return encodeUtf8Bytes(text);
  }
}
