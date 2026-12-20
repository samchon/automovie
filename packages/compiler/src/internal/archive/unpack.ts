import { AutoMovieGeometryPicture } from "@automovie/geometry";

import type { IAutoMovieCompilerStorage } from "../../session";
import { decode } from "../content";
import type { IQuery } from "../memo";

export function unpack(
  address: string,
  stored: IAutoMovieCompilerStorage.IStored | null,
): ReadonlyMap<string, ReturnType<IQuery["execute"]>> | undefined {
  if (!stored || stored.bytes.length !== stored.size || stored.size <= address.length) return;
  const bytes: Uint8Array = new Uint8Array(stored.bytes);
  const payload: Uint8Array = bytes.subarray(address.length);
  const checksum: string = AutoMovieGeometryPicture.digestAutoMovieBytes(payload);
  for (let i: number = 0; i < checksum.length; ++i)
    if (bytes[i] !== checksum.charCodeAt(i)) return;
  try {
    const row: unknown = decode(payload);
    if (!Array.isArray(row) || row.length !== 2 || row[0] !== address || !(row[1] instanceof Map)) return;
    for (const [key, result] of row[1])
      if (!AutoMovieGeometryPicture.isRawSha256(key.slice("sha256:".length))
          || !key.startsWith("sha256:") || typeof result.success !== "boolean" || !("value" in result)) return;
    return row[1];
  } catch {
    return;
  }
}
