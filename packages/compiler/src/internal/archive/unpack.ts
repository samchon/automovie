import { AutoMovieGeometryPicture } from "@automovie/geometry";

import type { IAutoMovieCompilerStorage } from "../../session";
import { decode } from "../content";
import type { IQuery } from "../memo";
import type { pack } from "./pack";

function validInput(entry: unknown): entry is pack.IInput {
  if (!entry || typeof entry !== "object") return false;
  const item = entry as Partial<pack.IInput>;
  return typeof item.collection === "string"
    && (item.id === undefined || typeof item.id === "string")
    && Array.isArray(item.path)
    && (item.mode === "index" || item.mode === "presence" || item.mode === "value")
    && (item.digest === undefined || typeof item.digest === "string");
}

export function unpack(
  address: string,
  stored: IAutoMovieCompilerStorage.IStored | null,
): unpack.IResult | undefined {
  if (!stored || stored.bytes.length !== stored.size || stored.size <= address.length) return;
  const bytes: Uint8Array = new Uint8Array(stored.bytes);
  const payload: Uint8Array = bytes.subarray(address.length);
  const checksum: string = AutoMovieGeometryPicture.digestAutoMovieBytes(payload);
  for (let i: number = 0; i < checksum.length; ++i)
    if (bytes[i] !== checksum.charCodeAt(i)) return;
  try {
    const row: unknown = decode(payload);
    if (!Array.isArray(row) || row.length !== 3 || row[0] !== address
        || !(row[1] instanceof Map) || !Array.isArray(row[2])) return;
    for (const [key, result] of row[1])
      if (typeof key !== "string" || !AutoMovieGeometryPicture.isRawSha256(key.slice("sha256:".length))
          || !key.startsWith("sha256:") || typeof result.success !== "boolean" || !("value" in result)) return;
    for (const item of row[2]) if (!validInput(item)) return;
    return { rows: row[1], inputs: row[2] };
  } catch {
    return;
  }
}

export namespace unpack {
  export interface IResult {
    readonly rows: ReadonlyMap<string, ReturnType<IQuery["execute"]>>;
    readonly inputs: readonly pack.IInput[];
  }
}
