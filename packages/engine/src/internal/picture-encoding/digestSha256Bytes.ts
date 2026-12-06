import { SHA256_INITIAL_STATE } from "./SHA256_INITIAL_STATE";
import { compressSha256Block } from "./compressSha256Block";

/**
 * SHA-256 (FIPS 180-4) of a byte sequence, as `sha256:` and lowercase
 * hexadecimal. Whole blocks are read straight from the input; only the final
 * one or two padded blocks are copied.
 */
export function digestSha256Bytes(bytes: Uint8Array): string {
  const state: Uint32Array = Uint32Array.from(SHA256_INITIAL_STATE);
  const schedule: Uint32Array = new Uint32Array(64);
  const whole: number = Math.floor(bytes.length / 64);
  if (whole !== 0) {
    const input: DataView = new DataView(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength,
    );
    for (let block: number = 0; block < whole; ++block)
      compressSha256Block(state, schedule, input, block * 64);
  }

  // Padding: the 0x80 terminator, zeroes, and the 64-bit big-endian bit
  // length, in one block when the tail leaves room for nine bytes, else two.
  const tail: number = bytes.length - whole * 64;
  const padded: Uint8Array = new Uint8Array(tail + 9 <= 64 ? 64 : 128);
  padded.set(bytes.subarray(whole * 64));
  padded[tail] = 0x80;
  const bits: number = bytes.length * 8;
  const view: DataView = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bits / 0x100000000));
  view.setUint32(padded.length - 4, bits >>> 0);
  for (let offset: number = 0; offset < padded.length; offset += 64)
    compressSha256Block(state, schedule, view, offset);

  let hex: string = "sha256:";
  for (const word of state) hex += word.toString(16).padStart(8, "0");
  return hex;
}
