import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";

import type { IKept } from "./IKept";
import type { IStore } from "./IStore";

/** Note that a value was answered, so that an input made of it needs no walk again. */
export function keepValue(
  store: IStore,
  value: object,
  owners: ReadonlyMap<object, number>,
): IKept {
  const id: number = ++store.keptIds;
  let named: Pick<IKept, "digest" | "bytes" | "named"> | undefined;
  let version: string | undefined;
  let contentDigest: string | undefined;
  let encodedSize: number | undefined;
  function materialize(): void {
    const encoded: Uint8Array = Plain.encodePlainContent(value).bytes;
    encodedSize = encoded.length;
    contentDigest = AutoMovieGeometryPicture.digestAutoMovieBytes(encoded);
  }
  /** Write the value once as it stands in another one. */
  function name(): Pick<IKept, "digest" | "bytes" | "named"> {
    if (named !== undefined) return named;
    const { bytes, parts } = Plain.encodePlainContent(value, undefined, {
      get: (item) => store.kept.get(item) ?? store.partDigests.get(item),
    });
    named = bytes.length < Plain.PLAIN_LARGE
      ? { digest: null, bytes: bytes.slice(), named: parts }
      : { digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes), bytes: undefined, named: [] };
    return named;
  }
  const kept: IKept = {
    id,
    owners,
    get digest(): string | null {
      return name().digest;
    },
    get bytes(): Uint8Array | undefined {
      return name().bytes;
    },
    get named(): readonly Plain.IPart[] {
      return name().named;
    },
    get version(): string {
      if (version === undefined) {
        const part: string | null = kept.digest;
        version = `content:${part ?? AutoMovieGeometryPicture.digestAutoMovieBytes(kept.bytes!)}`;
      }
      return version;
    },
    get contentDigest(): string {
      if (contentDigest === undefined) materialize();
      return contentDigest!;
    },
    get encodedSize(): number {
      if (encodedSize === undefined) materialize();
      return encodedSize!;
    },
  };
  store.kept.set(value, kept);
  return kept;
}
