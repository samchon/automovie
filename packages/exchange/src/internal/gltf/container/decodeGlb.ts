import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { GLB_BIN_CHUNK } from "./GLB_BIN_CHUNK";
import { GLB_JSON_CHUNK } from "./GLB_JSON_CHUNK";
import { GLB_MAGIC } from "./GLB_MAGIC";
import type { IParsedContainer } from "./IParsedContainer";
import { decodeJson } from "./decodeJson";

/**
 * Decode one GLB 2.0 container's mandatory JSON and optional BIN chunk.
 *
 * The first chunk must be the whole JSON, because nothing can be read without it. The
 * first BIN chunk is read as far as its bytes are present. A chunk of any other type
 * belongs to an extension and is skipped. Everything else that the format does not
 * allow is a finding.
 */
export function decodeGlb(
  bytes: Uint8Array,
  findings: IAutoMovieGltfInspection.IFinding[],
): IParsedContainer {
  if (bytes.byteLength < 20)
    throw new Error("GLB/VRM container is shorter than its mandatory header.");
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  if (view.getUint32(0, true) !== GLB_MAGIC)
    throw new Error("GLB/VRM container has an invalid magic value.");
  if (view.getUint32(4, true) !== 2)
    throw new Error("Only GLB container version 2 is supported.");
  const jsonLength: number = view.getUint32(12, true);
  if (
    jsonLength === 0 ||
    view.getUint32(16, true) !== GLB_JSON_CHUNK ||
    20 + jsonLength > bytes.byteLength
  )
    throw new Error("GLB first chunk is not one whole JSON chunk.");
  function tell(path: string, reason: string): void {
    findings.push({ path, reason });
  }
  if (view.getUint32(8, true) !== bytes.byteLength)
    tell(
      "GLB header",
      `It states ${view.getUint32(8, true)} bytes, but the file has ${bytes.byteLength}. All of them were read.`,
    );
  if (jsonLength % 4 !== 0)
    tell("GLB chunk 0", "Its length is no multiple of 4.");
  let cursor: number = 20 + jsonLength;
  let bin: Uint8Array | null = null;
  for (let place: number = 1; cursor < bytes.byteLength; ++place) {
    const path: string = `GLB chunk ${place}`;
    if (cursor + 8 > bytes.byteLength) {
      tell(path, "The file ends inside its header, so it was not read.");
      break;
    }
    const length: number = view.getUint32(cursor, true);
    const type: number = view.getUint32(cursor + 4, true);
    const start: number = cursor + 8;
    cursor = start + length;
    if (cursor > bytes.byteLength)
      tell(
        path,
        `It states ${length} bytes, but the file ends after ${bytes.byteLength - start} of them.`,
      );
    else if (length % 4 !== 0) tell(path, "Its length is no multiple of 4.");
    if (type === GLB_JSON_CHUNK)
      tell(path, "Only the first chunk may be JSON, so it was not read.");
    else if (type === GLB_BIN_CHUNK && bin !== null)
      tell(path, "The file already has a binary chunk, so it was not read.");
    else if (type === GLB_BIN_CHUNK) {
      if (place !== 1)
        tell(path, "The binary chunk must be the second one. It was read here.");
      bin = bytes.subarray(start, cursor);
    }
  }
  return {
    json: decodeJson(bytes.subarray(20, 20 + jsonLength), findings),
    format: "glb",
    bin,
  };
}
