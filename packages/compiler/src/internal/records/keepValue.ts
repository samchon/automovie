import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IKept } from "./IKept";
import type { IStore } from "./IStore";
import { chargeMetadata } from "./chargeMetadata";
import { digestBytes } from "./digestBytes";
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
  // A size request does not authorize hashing. Charge its encoding until
  // the digest consumes it or the answer retires, whichever comes first.
  function materialize(digest: boolean): void {
    const pending = kept.pendingContent;
    const encoded = pending ?? AutoMovieGeometryPlainContentOperations.encodePlainContent(value, undefined, undefined, store.activeTrial).bytes;
    const trial = store.activeTrial;
    if (!digest) {
      encodedSize = encoded.length;
      if (store.kept.get(value) === kept) {
        kept.pendingContent = encoded;
        chargeMetadata(store, encoded.buffer, encoded.buffer.byteLength);
      }
      retain(8);
      return;
    }
    const drop = pending ? undefined : trial?.hold(encoded.buffer);
    try {
      trial?.debit("operations", encoded.length);
      trial?.debit("traversed", encoded.length);
      contentDigest = digestBytes(encoded);
      const added = encodedSize === undefined ? 8 : 0;
      encodedSize = encoded.length;
      if (pending) {
        delete kept.pendingContent;
        chargeMetadata(store, pending.buffer);
      }
      retain(added + 2 * contentDigest.length);
    } finally {
      drop?.();
    }
  }
  /** Write the value once as it stands in another one. */
  function name(): Pick<IKept, "digest" | "bytes" | "named"> {
    if (kept.prepared !== undefined) return kept.prepared;
    const { bytes, parts } = AutoMovieGeometryPlainContentOperations.encodePlainContent(value, undefined, {
      get: (item) => store.kept.get(item) ?? store.partDigests.get(item) ??
        (!store.activeTrial ? store.activeEncodedParts?.get(item) : undefined),
    }, store.activeTrial);
    const trial = store.activeTrial;
    const drop = trial?.hold(bytes.buffer);
    const small = bytes.length < AutoMovieGeometryPlainContentOperations.PLAIN_LARGE;
    let release: (() => void) | undefined;
    let digestTextBytes: number = 0;
    try {
      trial?.debit("operations", bytes.length);
      trial?.debit("traversed", bytes.length);
      release = small ? trial?.reserve(bytes.length) : undefined;
      if (small) kept.prepared = { digest: null, bytes: bytes.slice(), named: parts };
      else {
        // A projected key can ask for a rig's links without the enclosing
        // rig. Keep the digests already computed for those children, never
        // the large buffer or the inline ranges that would require it.
        const named: AutoMovieGeometryPlainContentOperations.IPart[] = [];
        const seen = new Set<object>();
        for (const part of parts) {
          trial?.debit("dependencies");
          if (part.digest === null || store.kept.has(part.item) || seen.has(part.item)) continue;
          seen.add(part.item);
          digestTextBytes += 2 * part.digest.length;
          named.push({ ...part, first: named.length });
        }
        kept.prepared = {
          digest: digestBytes(bytes),
          bytes: undefined,
          named,
        };
      }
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
    retain(3 * 8 + 2 * (named.digest?.length ?? 0) + named.named.length * 6 * 8 + digestTextBytes);
    return named;
  }
  const localHash: string | undefined = store.activeLocalHashes?.get(value);
  const kept: IKept = {
    id,
    ...(localHash !== undefined && { localHash }),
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
        if (part === null && store.activeTrial) {
          store.activeTrial.debit("operations", kept.bytes!.length);
          store.activeTrial.debit("traversed", kept.bytes!.length);
        }
        version = `content:${part ?? digestBytes(kept.bytes!)}`;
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
