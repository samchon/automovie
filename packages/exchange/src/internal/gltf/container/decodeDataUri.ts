import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { decodeBase64 } from "./decodeBase64";

/**
 * Decodes RFC 2397 payload octets.
 *
 * Percent escapes produce literal octets and unescaped Unicode uses UTF-8. A percent
 * sign without two hexadecimal digits stands for itself, with a finding.
 */
export function decodeDataUri(
  uri: string,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): Uint8Array {
  const comma: number = uri.indexOf(",");
  if (comma < 5) throw new ImportFault(path, "The data URI has no comma.");
  const payload: string = uri.slice(comma + 1);
  if (uri.slice(5, comma).split(";").includes("base64"))
    return decodeBase64(payload, path, findings);
  const length: number = payload.length;
  let byteLength: number = 0;
  let incomplete: boolean = false;
  for (let index: number = 0; index < length; ++index) {
    const code: number = payload.charCodeAt(index);
    if (code === 0x25) {
      if (
        index + 2 < length &&
        hexNibble(payload.charCodeAt(index + 1)) >= 0 &&
        hexNibble(payload.charCodeAt(index + 2)) >= 0
      ) {
        ++byteLength;
        index += 2;
        continue;
      }
      incomplete = true;
      ++byteLength;
      continue;
    }
    if (code < 0x80) {
      ++byteLength;
    } else if (code < 0x800) {
      byteLength += 2;
    } else if (code >= 0xd800 && code <= 0xdbff && index + 1 < length) {
      const next: number = payload.charCodeAt(index + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        byteLength += 4;
        ++index;
      } else {
        byteLength += 3;
      }
    } else {
      byteLength += 3;
    }
  }
  if (incomplete)
    findings.push({
      path,
      reason:
        "A percent escape is incomplete. Its percent sign was read as itself.",
    });
  const output: Uint8Array = new Uint8Array(byteLength);
  let offset: number = 0;
  for (let index: number = 0; index < length; ++index) {
    const code: number = payload.charCodeAt(index);
    if (code === 0x25 && index + 2 < length) {
      const high: number = hexNibble(payload.charCodeAt(index + 1));
      const low: number = hexNibble(payload.charCodeAt(index + 2));
      if (high >= 0 && low >= 0) {
        output[offset++] = (high << 4) | low;
        index += 2;
        continue;
      }
    }
    if (code < 0x80) {
      output[offset++] = code;
    } else if (code < 0x800) {
      output[offset++] = 0xc0 | (code >> 6);
      output[offset++] = 0x80 | (code & 0x3f);
    } else if (code >= 0xd800 && code <= 0xdbff && index + 1 < length) {
      const next: number = payload.charCodeAt(index + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        const cp: number =
          0x10000 + (((code - 0xd800) << 10) | (next - 0xdc00));
        output[offset++] = 0xf0 | (cp >> 18);
        output[offset++] = 0x80 | ((cp >> 12) & 0x3f);
        output[offset++] = 0x80 | ((cp >> 6) & 0x3f);
        output[offset++] = 0x80 | (cp & 0x3f);
        ++index;
      } else {
        output[offset++] = 0xef;
        output[offset++] = 0xbf;
        output[offset++] = 0xbd;
      }
    } else if (code >= 0xd800 && code <= 0xdfff) {
      output[offset++] = 0xef;
      output[offset++] = 0xbf;
      output[offset++] = 0xbd;
    } else {
      output[offset++] = 0xe0 | (code >> 12);
      output[offset++] = 0x80 | ((code >> 6) & 0x3f);
      output[offset++] = 0x80 | (code & 0x3f);
    }
  }
  return output;
}

function hexNibble(code: number): number {
  if (code >= 0x30 && code <= 0x39) return code - 0x30;
  if (code >= 0x41 && code <= 0x46) return code - 0x37;
  if (code >= 0x61 && code <= 0x66) return code - 0x57;
  return -1;
}
