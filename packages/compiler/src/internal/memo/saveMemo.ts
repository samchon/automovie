import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { decode, encode, type IEncoding, orderMaps } from "../content";
import type { IFrame } from "./IFrame";
import type { IIntern } from "./IIntern";
import type { IMemo } from "./IMemo";
import type { IQuery } from "./IQuery";
import type { IRequest } from "./IRequest";
import type { IStore } from "./IStore";
import { backdate } from "./backdate";
import { charge } from "./charge";
import { releaseHeader } from "./releaseHeader";
import { releaseValue } from "./releaseValue";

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
  const extras: Map<object, number> = new Map();
  if (retained.success) query.allocations?.(retained.value, (owner: object, size: number): void => {
    if (!Number.isSafeInteger(size) || size < 0) throw new RangeError("Invalid allocation size");
    if (store.handles.has(owner)) throw new Error("A query handle escaped its request");
    const bytes: number | undefined = extras.get(owner) ?? store.allocations.get(owner)?.bytes
      ?? (value?.owners ?? encoded?.owners)?.get(owner) ?? (owner instanceof ArrayBuffer ? owner.byteLength : undefined);
    if (bytes !== undefined && bytes !== size) throw new RangeError("Conflicting sizes for a shared allocation");
    extras.set(owner, size);
  });
  const entry: string = request.entry;
  const name: string = query.name;
  const inserted: number = old?.inserted ?? ++store.insertions;
  const access: number = fetch ? ++store.accessClock : old?.access ?? 0;
  const count: number = (old?.count ?? 0) + Number(fetch);
  const references: number = old?.references ?? 0;
  const argument: IIntern | undefined = key.input !== null && typeof key.input === "object"
    ? store.values.get(key.input) : undefined;
  const header: IEncoding = encode({
    id, entry, name, digest: hash, key: argument ? { ...key, input: argument.digest } : key,
    ...frame, inserted, access, count, references, changed, verified, bytes: 0,
    extras: extras.size ? [...extras.values()] : [],
  }, undefined, argument ? undefined : store.values);
  const nested: readonly IIntern[] | undefined = !argument && header.interns
    ? header.interns.map((item) => store.values.get(item)!) : undefined;
  if (!value) {
    if (query.opaque) {
      value = { digest: hash, result, bytes: 0, owners: new Map(), references: 0, durability: frame.durability };
    } else {
      const bytes: number = encoded!.overhead + encode({
        digest: hash, inputDigest: hash, references: 0, durability: frame.durability, bytes: 0,
        owners: encoded!.owners.size ? [...encoded!.owners.values()] : [],
      }).bytes.length;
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
    bytes: header.overhead, owners: header.owners,
  };
  store.memos.set(id, memo);
  store.bytes += header.overhead;
  if (header.owners.size) charge(store, header.owners, 1);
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
