import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { decode, encode, type IEncoding, orderMaps } from "../content";
import type { IFrame } from "./IFrame";
import type { IIntern } from "./IIntern";
import type { IMemo } from "./IMemo";
import type { IQuery } from "./IQuery";
import type { IRead } from "./IRead";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { backdate } from "./backdate";
import { charge } from "./charge";
import { releaseHeader } from "./releaseHeader";
import { releaseValue } from "./releaseValue";

const EMPTY_MAP: ReadonlyMap<object, number> = new Map();

function primitiveBytes(value: unknown): number {
  if (value === null) return 1;
  switch (typeof value) {
    case "undefined":
    case "boolean":
      return 1;
    case "number":
      return 9;
    case "string":
      return 9 + value.length * 2;
    case "bigint":
      return 9 + String(value).length * 2;
    default:
      return 1;
  }
}

function readsBytes(reads: readonly IRead[]): number {
  let total: number = 9;
  for (let i: number = 0; i < reads.length; ++i) {
    const read: IRead = reads[i]!;
    if (read.type === "query") {
      total += 65 + read.id.length * 2;
    } else {
      total += 9 + 35 + 29 + read.collection.length * 2
        + 12 + (read.id === undefined ? 1 : 9 + read.id.length * 2)
        + 25 + read.mode.length * 2
        + 20 + (read.digest === undefined ? 1 : 9 + read.digest.length * 2)
        + 33 + 37 + (read.created === undefined ? 0 : 31) + 25;
      for (let j: number = 0; j < read.path.length; ++j) {
        const seg = read.path[j]!;
        if (typeof seg === "string") total += 9 + seg.length * 2;
        else if (typeof seg === "number") total += 9;
        else total += 30 + seg.id.length * 2;
      }
    }
  }
  return total;
}

function headerOverheadBytes(
  id: string,
  entry: string,
  name: string,
  hash: string,
  keyOverhead: number,
  frame: IFrame,
  extrasCount: number,
): number {
  // Exact canonical encode() overhead for the 16+ header fields without allocating or serializing.
  return 341
    + id.length * 2 + entry.length * 2 + name.length * 2 + hash.length * 2
    + keyOverhead
    + readsBytes(frame.reads)
    + (frame.restored === undefined ? 0 : 25)
    + extrasCount * 9;
}

function internMetadataBytes(hash: string, ownersCount: number): number {
  return 207 + hash.length * 4 + ownersCount * 9;
}

export function saveMemo(
  request: IRequest,
  id: string,
  query: IQuery,
  key: IAutoMovieCompilerRegistry.IKey<unknown>,
  frame: IFrame,
  result: ReturnType<IQuery["execute"]>,
  fetch: boolean,
): IMemo {
  const store: IStore = request.store;
  const old: IMemo | undefined = store.memos.get(id);
  const verified: number = request.forest.revision;
  let hash: string;
  let encoded: IEncoding | undefined;
  let value: IIntern | undefined;
  if (query.opaque) {
    if (result.success && result.value !== null && typeof result.value === "object" && store.handles.has(result.value))
      throw new Error("A query handle escaped its request");
    hash = `opaque:${id}@${verified}:${store.insertions + 1}`;
  } else {
    encoded = encode(result, store.handles);
    if (encoded.shared) {
      result = decode(encoded.bytes) as ReturnType<IQuery["execute"]>;
      encoded = encode(result);
    } else if (encoded.unordered) result = orderMaps(result);
    hash = AutoMovieGeometryPicture.digestAutoMovieBytes(encoded.bytes);
    value = store.interned.get(hash);
  }
  const changed: number = query.opaque
    ? verified
    : old?.digest === hash && !frame.untracked && !old.untracked && !old.restored
      && frame.durability >= old.durability
      ? backdate(old.changed, frame.changed)
      : old ? verified : frame.changed;
  const retained: ReturnType<IQuery["execute"]> = value?.result ?? result;
  let extrasMap: Map<object, number> | undefined;
  if (retained.success) query.allocations?.(retained.value, (owner: object, size: number): void => {
    if (!Number.isSafeInteger(size) || size < 0) throw new RangeError("Invalid allocation size");
    if (store.handles.has(owner)) throw new Error("A query handle escaped its request");
    const bytes: number | undefined = extrasMap?.get(owner) ?? store.allocations.get(owner)?.bytes
      ?? (value?.owners ?? encoded?.owners)?.get(owner) ?? (owner instanceof ArrayBuffer ? owner.byteLength : undefined);
    if (bytes !== undefined && bytes !== size) throw new RangeError("Conflicting sizes for a shared allocation");
    (extrasMap ??= new Map()).set(owner, size);
  });
  const extras: ReadonlyMap<object, number> = extrasMap ?? EMPTY_MAP;
  const entry: string = request.entry;
  const name: string = query.name;
  const inserted: number = old?.inserted ?? ++store.insertions;
  const access: number = fetch ? ++store.accessClock : old?.access ?? 0;
  const count: number = (old?.count ?? 0) + Number(fetch);
  const references: number = old?.references ?? 0;
  const argument: IIntern | undefined = key.input !== null && typeof key.input === "object"
    ? store.values.get(key.input) : undefined;
  let keyOverhead: number;
  let headerOwners: ReadonlyMap<object, number> = EMPTY_MAP;
  let nested: readonly IIntern[] | undefined;
  if (argument) {
    keyOverhead = 9 + (16 + 9 + key.type.length * 2) + (18 + 9 + argument.digest.length * 2)
      + (key.occurrence === undefined ? 0 : 28 + encode(key.occurrence).overhead);
  } else if (key.occurrence === undefined && (key.input === null || typeof key.input !== "object")) {
    keyOverhead = 9 + (16 + 9 + key.type.length * 2) + (18 + primitiveBytes(key.input));
  } else {
    const keyEncoded: IEncoding = encode(key, undefined, store.values);
    keyOverhead = keyEncoded.overhead;
    headerOwners = keyEncoded.owners;
    if (keyEncoded.interns) nested = keyEncoded.interns.map((item) => store.values.get(item)!);
  }
  const headerBytes: number = headerOverheadBytes(id, entry, name, hash, keyOverhead, frame, extras.size);
  if (!value) {
    if (query.opaque) {
      value = { digest: hash, result, bytes: 0, owners: EMPTY_MAP, references: 0, durability: frame.durability };
    } else {
      const bytes: number = encoded!.overhead + internMetadataBytes(hash, encoded!.owners.size);
      value = { digest: hash, result, bytes, owners: encoded!.owners, references: 0, durability: frame.durability };
      store.interned.set(hash, value);
      if (result.success && result.value !== null && typeof result.value === "object")
        store.values.set(result.value, value);
      store.bytes += bytes;
      if (value.owners.size) charge(store, value.owners, 1);
    }
  }
  ++value.references;
  if (argument) ++argument.references;
  if (nested) for (const item of nested) ++item.references;
  value.durability = Math.min(value.durability, frame.durability);
  const memo: IMemo = {
    ...frame, id, entry, name, digest: hash, key, argument, ...(nested ? { arguments: nested } : {}),
    changed, verified, value, inserted, count, references, access, visited: false, extras,
    bytes: headerBytes, owners: headerOwners,
  };
  store.memos.set(id, memo);
  store.bytes += headerBytes;
  if (headerOwners.size) charge(store, headerOwners, 1);
  if (extras.size) charge(store, extras, 1);
  for (const read of frame.reads)
    if (read.type === "query") ++store.memos.get(read.id)!.references;
  if (old) {
    releaseValue(store, old);
    releaseHeader(store, old);
  }
  if (memo.untracked) request.transient.add(id);
  else request.admitted.push(memo);
  store.peak = Math.max(store.peak, store.bytes);
  return memo;
}
