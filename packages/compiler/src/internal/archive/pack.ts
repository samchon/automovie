import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { encode } from "../content";
import type { IObservation } from "../inputs";
import type { IQuery } from "../memo";

export function pack(
  address: string,
  rows: ReadonlyMap<string, ReturnType<IQuery["execute"]>>,
  inputs: readonly pack.IInput[],
  edges: ReadonlyMap<string, readonly pack.IInput[]>,
): Uint8Array {
  // Never pass store.values here so intern tag 12 cannot enter serialized archive bytes.
  const payload: Uint8Array = encode([address, rows, inputs, edges]).bytes;
  const checksum: string = AutoMovieGeometryPicture.digestAutoMovieBytes(payload);
  const bytes: Uint8Array = new Uint8Array(checksum.length + payload.length);
  for (let i: number = 0; i < checksum.length; ++i) bytes[i] = checksum.charCodeAt(i);
  bytes.set(payload, checksum.length);
  return bytes;
}

export namespace pack {
  export type IInput = Pick<IObservation, "collection" | "id" | "path" | "mode" | "digest">;
}
