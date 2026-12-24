import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { encode } from "../content";
import type { IKept } from "./IKept";
import type { IStore } from "./IStore";

/** Note that a value was answered, so that an input made of it needs no walk again. */
export function keepValue(store: IStore, value: object, owners: ReadonlyMap<object, number>): IKept {
  let digest: string | undefined;
  const kept: IKept = {
    owners,
    get digest(): string {
      digest ??= AutoMovieGeometryPicture.digestAutoMovieBytes(encode(value, undefined, {
        get: (item) => item === value ? undefined : store.kept.get(item),
      }).bytes);
      return digest;
    },
  };
  store.kept.set(value, kept);
  return kept;
}
