import { AutoMovieGeometryPlainContentOperations as Plain, AutoMovieGeometryPicture } from "@automovie/geometry";

import type { IKept } from "./IKept";
import type { IStore } from "./IStore";

/** Note that a value was answered, so that an input made of it needs no walk again. */
export function keepValue(
  store: IStore,
  value: object,
  owners: ReadonlyMap<object, number>,
): IKept {
  const id: number = ++store.keptIds;
  let digest: string | null | undefined;
  let version: string | undefined;
  const kept: IKept = {
    id,
    owners,
    get digest(): string | null {
      if (digest === undefined) digest = Plain.digestPlainPart(value, store.kept);
      return digest;
    },
    get version(): string {
      if (version === undefined) {
        const part: string | null = kept.digest;
        version = `content:${part ?? AutoMovieGeometryPicture.digestAutoMovieBytes(
          Plain.encodePlainContent(value, undefined, store.kept).bytes,
        )}`;
      }
      return version;
    },
  };
  store.kept.set(value, kept);
  return kept;
}
