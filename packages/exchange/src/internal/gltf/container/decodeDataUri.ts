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
  const encoder: TextEncoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let literal: number = 0;
  let incomplete: boolean = false;
  for (let index: number = 0; index < payload.length; ++index) {
    if (payload.charCodeAt(index) !== 0x25) continue;
    const hex: string = payload.slice(index + 1, index + 3);
    if (/^[0-9A-Fa-f]{2}$/u.test(hex) === false) {
      incomplete = true;
      continue;
    }
    chunks.push(
      encoder.encode(payload.slice(literal, index)),
      Uint8Array.of(Number.parseInt(hex, 16)),
    );
    index += 2;
    literal = index + 1;
  }
  chunks.push(encoder.encode(payload.slice(literal)));
  if (incomplete)
    findings.push({
      path,
      reason:
        "A percent escape is incomplete. Its percent sign was read as itself.",
    });
  const output: Uint8Array = new Uint8Array(
    chunks.reduce(
      (total: number, chunk: Uint8Array): number => total + chunk.byteLength,
      0,
    ),
  );
  let offset: number = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return output;
}
