import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";

const DIGITS: Int8Array = new Int8Array(128).fill(-1);
for (let digit: number = 0; digit < 26; ++digit) {
  DIGITS[65 + digit] = digit;
  DIGITS[97 + digit] = 26 + digit;
}
for (let digit: number = 0; digit < 10; ++digit)
  DIGITS[48 +
  digit] = 52 + digit;
DIGITS[43] = 62;
DIGITS[47] = 63;

/**
 * Decodes base64 text to its whole bytes.
 *
 * Text whose padding or spare bits differ from the canonical spelling of
 * [RFC 4648 §3.5](https://www.rfc-editor.org/rfc/rfc4648.html#section-3.5) gives the
 * same bytes and a finding.
 */
export function decodeBase64(
  text: string,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): Uint8Array {
  let length: number = text.length;
  while (length > 0 && text.charCodeAt(length - 1) === 0x3d) --length;
  const bytes: Uint8Array = new Uint8Array(Math.floor((length * 3) / 4));
  let held: number = 0;
  let bits: number = 0;
  let to: number = 0;
  for (let index: number = 0; index < length; ++index) {
    const digit: number = DIGITS[text.charCodeAt(index)] ?? -1;
    if (digit === -1)
      throw new ImportFault(
        path,
        `Character ${index} of its base64 text is no base64 digit.`,
      );
    held = (held << 6) | digit;
    bits += 6;
    if (bits < 8) continue;
    bits -= 8;
    bytes[to++] = held >> bits;
    held &= (1 << bits) - 1;
  }
  if (text.length !== Math.ceil(length / 4) * 4 || held !== 0 || bits === 6)
    findings.push({
      path,
      reason: "Its base64 text is not canonical. The whole bytes in it were read.",
    });
  return bytes;
}
