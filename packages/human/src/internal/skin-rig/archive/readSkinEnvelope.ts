import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";

import type { IHumanSkinDecodeOptions } from "./IHumanSkinDecodeOptions";
import type { IHumanSkinHeader } from "./IHumanSkinHeader";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { digestHumanSkinArchive } from "./digestHumanSkinArchive";

/** Verify the complete trailer and header before copying or unpacking any tensor. */
export function readSkinEnvelope(
  bytes: Uint8Array,
  identity: string,
  maximumBytes: number,
  options?: IHumanSkinDecodeOptions,
): ISkinEnvelope {
  if (!Number.isSafeInteger(maximumBytes) || bytes.length > maximumBytes)
    throw new Error("Prepared skin exceeds byte budget");
  const end: number = bytes.length - 32;
  if (end < 8) throw new Error("Damaged prepared skin trailer");
  const payload: Uint8Array = bytes.subarray(0, end);
  const trailer: Uint8Array =
    options?.digest === undefined
      ? digestHumanSkinArchive(payload)
      : options.digest(payload);
  if (trailer.byteLength !== 32)
    throw new Error(
      `decodeHumanSkin: digest hook returned ${trailer.byteLength} bytes, expected 32`,
    );
  for (let i: number = 0; i < 32; ++i)
    if (trailer[i] !== bytes[end + i])
      throw new Error("Damaged prepared skin trailer");
  const view: DataView = new DataView(bytes.buffer, bytes.byteOffset, end);
  const start: number = 8 + Number(view.getBigUint64(0, true));
  if (start > end || start % 8 !== 0 || bytes[8] !== 0x7b)
    throw new Error("Invalid prepared skin header");
  const header: IHumanSkinHeader = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(8, start)),
  );
  const metadata: Record<string, string> = header.__metadata__;
  if (metadata?.version !== String(PREPARED_SKIN_VERSION))
    throw new Error("Unsupported prepared skin version");
  if (
    metadata.identity !== identity ||
    !AutoMovieGeometrySha256DigestPattern.test(identity)
  )
    throw new Error("Incompatible prepared skin identity");
  if (typeof metadata.skin !== "string")
    throw new Error("Missing prepared skin metadata");
  return { header, start, end };
}

interface ISkinEnvelope {
  readonly header: IHumanSkinHeader;
  readonly start: number;
  readonly end: number;
}
