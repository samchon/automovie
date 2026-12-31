import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations,
} from "@automovie/geometry";

import type { IKept } from "./IKept";
import type { IStore } from "./IStore";
import { chargeMetadata } from "./chargeMetadata";
import { sampleWorking } from "./sampleWorking";

/** Note that a value was answered, so that an input made of it needs no walk again. */
export function keepValue(
  store: IStore,
  value: object,
  owners: ReadonlyMap<object, number>,
): IKept {
  const id: number = ++store.keptIds;
  let version: string | undefined;
  let contentDigest: string | undefined;
  let encodedSize: number | undefined;
  function retain(bytes: number): void {
    if (store.kept.get(value) !== kept) return;
    kept.metadataBytes = (kept.metadataBytes ?? 0) + bytes;
    store.bytes += bytes;
    store.peak = Math.max(store.peak, store.bytes);
    if (store.activeTrial) sampleWorking(store);
  }
  function materialize(digest: boolean): void {
    const encoded: Uint8Array = AutoMovieGeometryPlainContentOperations.encodePlainContent(value).bytes;
    const trial = store.activeTrial;
    const drop = trial?.hold(encoded.buffer);
    try {
      if (encodedSize === undefined) retain(8);
      encodedSize = encoded.length;
      if (digest) {
        trial?.debit("traversed", encoded.length);
        contentDigest = AutoMovieGeometryPicture.digestAutoMovieBytes(encoded);
        retain(2 * contentDigest.length);
      }
    } finally {
      drop?.();
    }
  }
  /** Write the value once as it stands in another one. */
  function name(): Pick<IKept, "digest" | "bytes" | "named"> {
    if (kept.prepared !== undefined) return kept.prepared;
    const { bytes, parts } = AutoMovieGeometryPlainContentOperations.encodePlainContent(value, undefined, {
      get: (item) => store.kept.get(item) ?? store.partDigests.get(item),
    });
    const trial = store.activeTrial;
    const drop = trial?.hold(bytes.buffer);
    const small = bytes.length < AutoMovieGeometryPlainContentOperations.PLAIN_LARGE;
    trial?.debit("traversed", bytes.length);
    const release = small ? trial?.reserve(bytes.length) : undefined;
    try {
      kept.prepared = small
        ? { digest: null, bytes: bytes.slice(), named: parts }
        : { digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes), bytes: undefined, named: [] };
    } finally {
      release?.();
      drop?.();
    }
    const named = kept.prepared;
    if (named.bytes && store.kept.get(value) === kept) {
      kept.encoding = named.bytes.buffer;
      chargeMetadata(store, kept.encoding, kept.encoding.byteLength);
    }
    // Each named part has an item, a digest, two offsets and a child range.
    retain(3 * 8 + 2 * (named.digest?.length ?? 0) + named.named.length * 6 * 8);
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
    get named(): readonly AutoMovieGeometryPlainContentOperations.IPart[] {
      return name().named;
    },
    get version(): string {
      if (version === undefined) {
        const part: string | null = kept.digest;
        version = `content:${part ?? AutoMovieGeometryPicture.digestAutoMovieBytes(kept.bytes!)}`;
        retain(2 * version.length);
      }
      return version;
    },
    get contentDigest(): string {
      if (contentDigest === undefined) materialize(true);
      return contentDigest!;
    },
    get encodedSize(): number {
      if (encodedSize === undefined) materialize(false);
      return encodedSize!;
    },
  };
  store.kept.set(value, kept);
  return kept;
}
