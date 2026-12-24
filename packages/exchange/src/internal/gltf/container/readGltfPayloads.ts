import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { formatCount } from "../../text/formatCount";
import type { IReadGltfPayloadsProps } from "./IReadGltfPayloadsProps";
import { decodeDataUri } from "./decodeDataUri";
import { resourceUri } from "./resourceUri";

/**
 * Finds the bytes of every declared buffer.
 *
 * Only the first buffer of a GLB file can use its binary chunk, which may hold up to
 * three bytes of padding. Any other difference from the declared length is told, and
 * the bytes that are present are read.
 *
 * @returns The bytes in declared order, with `null` for a buffer without any.
 */
export function readGltfPayloads(
  props: IReadGltfPayloadsProps,
): (Uint8Array | null)[] {
  const { bin, buffers, findings }: IReadGltfPayloadsProps = props;
  if (bin !== null && (buffers.length === 0 || buffers[0]!.uri !== undefined))
    findings.push({
      path: "BIN",
      reason:
        "The first buffer does not use the binary chunk, so its bytes were not read.",
    });
  return buffers.map(
    (buffer: Record<string, unknown>, index: number): Uint8Array | null =>
      takePart(
        findings,
        (): Uint8Array => readPayload(props, buffer, index),
        null,
        "Nothing that it stores was read.",
      ),
  );
}

function readPayload(
  { format, bin, resolveResource, findings }: IReadGltfPayloadsProps,
  buffer: Record<string, unknown>,
  index: number,
): Uint8Array {
  const path: string = `buffers[${index}]`;
  let bytes: Uint8Array | null;
  if (buffer.uri === undefined) {
    if (index !== 0)
      throw new ImportFault(
        `${path}.uri`,
        "It is missing, and only the first buffer can use a binary chunk.",
      );
    if (bin === null)
      throw new ImportFault(
        `${path}.uri`,
        format === "gltf"
          ? "It is missing, and glTF JSON has no binary chunk."
          : "It is missing, and the GLB file has no binary chunk.",
      );
    bytes = bin;
  } else {
    const uri: string = resourceUri(buffer.uri, `${path}.uri`);
    bytes = uri.startsWith("data:")
      ? decodeDataUri(uri, `${path}.uri`, findings)
      : (resolveResource?.(uri) ?? null);
    if (bytes === null)
      throw new ImportFault(`${path}.uri`, `No bytes were supplied for "${uri}".`);
  }
  const { byteLength: declared }: Record<string, unknown> = buffer;
  const present: number = bytes.byteLength;
  if (
    typeof declared !== "number" ||
    present < declared ||
    present > declared + (bytes === bin ? 3 : 0)
  )
    findings.push({
      path: `${path}.byteLength`,
      reason: `The file states ${JSON.stringify(declared)}, but the buffer has ${formatCount(present, "byte")}. The present bytes were read.`,
    });
  return bytes;
}
