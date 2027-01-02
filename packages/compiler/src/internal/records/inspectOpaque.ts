import type { IKept } from "./IKept";
import type { IStore } from "./IStore";
import { slotKind } from "./inputs/slotKind";

const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype);
const TYPED_ARRAY_TAG: (() => string | undefined) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, Symbol.toStringTag)?.get;
const TYPED_ARRAY_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "buffer")?.get;
const TYPED_ARRAY_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "length")?.get;
const DATA_VIEW_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "buffer")?.get;

/**
 * Walk an opaque answer once to reject any escaped query handle and account for
 * its reachable byte size (buffers, strings, collections and object slots) so
 * session and shared-store capacities bound opaque records honestly.
 *
 * Report each owner with its size. A reference costs eight bytes and a string two per code unit.
 * @reference [ECMA-262](https://tc39.es/ecma262/multipage/structured-data.html#sec-arraybuffer.isview): views reference a backing buffer.
 */
export function inspectOpaque(
  store: Pick<IStore, "handles" | "kept"> &
    Partial<Pick<IStore, "opaqueKept" | "immutable" | "frozenVerified" | "charges" | "verifiedPlain" | "brands" | "ownedViews" |
      "ordinarySlots" | "trustedPlain" | "activeTrial" | "requests">>,
  root: unknown,
  retain: (item: object, bytes: number) => void,
  seen: Set<object> = new Set(),
  projected?: Pick<ReadonlySet<object>, "has">,
): number {
  const stack: object[] = [];
  const work = store.activeTrial;
  // A prototype change cannot add internal slots. A new property can
  // contain a handle, so always inspect descriptors and children anew.
  if (!store.brands && store.requests) store.ordinarySlots ??= new WeakSet();
  const ordinary = store.ordinarySlots;
  const trustedPlain = store.trustedPlain;
  let declaredFrom = Infinity;
  let verifiedFrom = Infinity;
  let trustedFrom = Infinity;
  let bytes: number = 0;
  const visit = (item: unknown): void => {
    work?.debit("traversed", 8);
    bytes += 8;
    if (typeof item === "string") bytes += 2 * item.length;
    else if (typeof item === "bigint") bytes += 2 * String(item).length;
    else if (typeof item === "function" || (typeof item === "object" && item !== null)) {
      const count: number = seen.size;
      if (seen.add(item).size !== count) stack.push(item);
    }
  };
  const visitProperty = (owner: object, key: string | symbol): void => {
    const desc: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(
      owner,
      key,
    );
    if (desc === undefined) return;
    if ("value" in desc) visit(desc.value);
    if (desc.get !== undefined) visit(desc.get);
    if (desc.set !== undefined) visit(desc.set);
  };
  visit(root);
  for (
    let obj: object | undefined = stack.pop();
    obj !== undefined;
    obj = stack.pop()
  ) {
    if (store.handles.has(obj))
      throw new Error("A query handle escaped its request");
    const kept: IKept | undefined = store.kept.get(obj);
    if (kept !== undefined) {
      retain(obj, kept.owners.get(obj)!);
      continue;
    }
    const opaqueOwners: ReadonlyMap<object, number> | undefined =
      store.opaqueKept?.get(obj);
    if (opaqueOwners !== undefined) {
      retain(obj, opaqueOwners.get(obj)!);
      continue;
    }
    // Deeply frozen plain lists/subtrees already verified by the store hold no handles,
    // buffers or maps, so they reuse their existing charge or flat byte count in O(1).
    if (store.immutable?.has(obj)) {
      const charged = store.charges?.get(obj);
      if (charged !== undefined) {
        retain(obj, charged.bytes);
        continue;
      }
      const measured: number | undefined = store.verifiedPlain?.get(obj);
      if (measured !== undefined && measured > 0) {
        bytes += measured;
        continue;
      }
    }
    // A declaration projection holds only frozen data. Its descendants stay
    // above the siblings already on the stack when the projection was popped.
    if (projected && stack.length < declaredFrom)
      declaredFrom = projected.has(obj) ? stack.length : Infinity;
    if (declaredFrom !== Infinity) {
      if (Array.isArray(obj)) {
        for (let i = 0; i < obj.length; ++i) {
          work?.debit("operations");
          if (Object.hasOwn(obj, i)) visit(obj[i]);
        }
      } else {
        const record = obj as Readonly<Record<string, unknown>>;
        for (const name in record)
          if (Object.hasOwn(record, name)) {
            work?.debit("operations");
            visit(record[name]);
          }
      }
      continue;
    }
    // Store-frozen Map-free plain subtrees hold only frozen plain data and binary storage,
    // with zero accessors, symbols, non-enumerable keys, or handles.
    const frozenVerified = store.frozenVerified;
    if (frozenVerified && stack.length < verifiedFrom)
      verifiedFrom = frozenVerified.has(obj) ? stack.length : Infinity;
    if (verifiedFrom !== Infinity) {
      if (ArrayBuffer.isView(obj)) {
        if (store.ownedViews?.has(obj)) {
          visit(readDataViewBuffer(obj) ?? TYPED_ARRAY_BUFFER?.call(obj) ?? obj.buffer);
          continue;
        }
      } else if (obj instanceof ArrayBuffer) {
        retain(obj, obj.byteLength);
        continue;
      } else if (Array.isArray(obj)) {
        for (let i = 0; i < obj.length; ++i) {
          work?.debit("operations");
          if (Object.hasOwn(obj, i)) visit(obj[i]);
        }
        continue;
      } else if (Object.getPrototypeOf(obj) === Object.prototype || Object.getPrototypeOf(obj) === null) {
        if (store.brands !== undefined) {
          work?.debit("operations");
          store.brands.isMap(obj);
        }
        const record = obj as Readonly<Record<string, unknown>>;
        for (const name in record)
          if (Object.hasOwn(record, name)) {
            work?.debit("operations");
            visit(record[name]);
          }
        continue;
      }
    }
    // Compiler-internal trusted engine subtrees hold only standard plain objects, arrays,
    // Maps, Sets, and binary views/buffers with zero getters, symbols, or masked prototypes.
    // Every reachable object is still checked against `store.handles` and charged honestly.
    if (trustedPlain && stack.length < trustedFrom)
      trustedFrom = trustedPlain.has(obj) ? stack.length : Infinity;
    if (trustedFrom !== Infinity) {
      if (ArrayBuffer.isView(obj)) {
        visit(readDataViewBuffer(obj) ?? TYPED_ARRAY_BUFFER?.call(obj) ?? obj.buffer);
        continue;
      }
      if (obj instanceof ArrayBuffer) {
        retain(obj, obj.byteLength);
        continue;
      }
      if (Array.isArray(obj)) {
        for (let i = 0; i < obj.length; ++i) {
          work?.debit("operations");
          if (Object.hasOwn(obj, i)) visit(obj[i]);
        }
        continue;
      }
      if (obj instanceof Map) {
        for (const [k, v] of Map.prototype.entries.call(obj)) {
          work?.debit("operations", 2);
          visit(k);
          visit(v);
        }
        continue;
      }
      if (obj instanceof Set) {
        for (const v of Set.prototype.values.call(obj)) {
          work?.debit("operations");
          visit(v);
        }
        continue;
      }
      const proto: unknown = Object.getPrototypeOf(obj);
      if (proto === Object.prototype || proto === null) {
        if (store.brands !== undefined) {
          work?.debit("operations");
          store.brands.isMap(obj);
        }
        const record = obj as Readonly<Record<string, unknown>>;
        for (const name in record)
          if (Object.hasOwn(record, name)) {
            work?.debit("operations");
            visit(record[name]);
          }
        continue;
      }
    }
    // Frozen plain arrays and records already verified by `measureValue` contain
    // only own enumerable string/index data properties and zero accessors or symbols.
    if (store.verifiedPlain?.has(obj) && Object.isFrozen(obj)) {
      if (Array.isArray(obj)) {
        for (let i = 0; i < obj.length; ++i) {
          work?.debit("operations");
          if (Object.hasOwn(obj, i)) visit(obj[i]);
        }
        continue;
      }
      const proto: unknown = Object.getPrototypeOf(obj);
      if (
        (proto === Object.prototype || proto === null) &&
        !ArrayBuffer.isView(obj)
      ) {
        if (store.brands !== undefined) {
          work?.debit("operations");
          store.brands.isMap(obj);
        }
        const record = obj as Readonly<Record<string, unknown>>;
        for (const name in record)
          if (Object.hasOwn(record, name)) {
            work?.debit("operations");
            visit(record[name]);
          }
        continue;
      }
    }
    const view: ArrayBufferView | null = ArrayBuffer.isView(obj) ? obj : null;
    if (view && store.ownedViews?.has(view)) {
      // The view is closed to extra properties. Its buffer is a separate
      // owner and can still expose a handle through a symbol or accessor.
      visit(readDataViewBuffer(view) ?? TYPED_ARRAY_BUFFER?.call(view) ?? view.buffer);
      continue;
    }
    const array: boolean = Array.isArray(obj);
    const keys: readonly (string | symbol)[] = Reflect.ownKeys(obj);
    work?.debit("operations", keys.length);
    let first: number = 0;
    if (array || typeof obj === "function") {
      // Its parts are its properties.
    } else if (view !== null) {
      const dataViewBuffer: ArrayBufferLike | null = readDataViewBuffer(view);
      if (dataViewBuffer !== null) {
        visit(dataViewBuffer);
      } else {
        visit(
          TYPED_ARRAY_BUFFER !== undefined
            ? TYPED_ARRAY_BUFFER.call(view)
            : view.buffer,
        );
        // The keys of a typed array begin with its indices, whose numbers lie in the buffer.
        first =
          TYPED_ARRAY_LENGTH !== undefined
            ? TYPED_ARRAY_LENGTH.call(view)
            : ((view as { readonly length?: number }).length ?? 0);
      }
    } else if (!ordinary?.has(obj)) {
      const verified: boolean = store.verifiedPlain?.has(obj) === true;
      work?.debit("operations");
      const result = slotKind(obj, store.brands, verified);
      if (result.kind === "map") {
        for (const [k, v] of Map.prototype.entries.call(obj)) {
          work?.debit("operations", 2);
          visit(k);
          visit(v);
        }
      } else if (result.kind === "set") {
        for (const v of Set.prototype.values.call(obj)) {
          work?.debit("operations");
          visit(v);
        }
      } else if (result.kind === "buffer" || result.kind === "shared") {
        retain(obj, result.length);
      } else if (!verified) ordinary?.add(obj);
    }
    for (let i: number = first; i < keys.length; ++i)
      if (!array || keys[i] !== "length") visitProperty(obj, keys[i]!);
  }
  return bytes;
}

/** Read intrinsic backing buffer of a DataView across realms, or null if `item` is a TypedArray. */
function readDataViewBuffer(item: ArrayBufferView): ArrayBufferLike | null {
  // The intrinsic tag reads the internal slot even on a detached array.
  if (TYPED_ARRAY_TAG?.call(item) !== undefined) return null;
  if (DATA_VIEW_BUFFER !== undefined) {
    try {
      return DATA_VIEW_BUFFER.call(item);
    } catch {
      return null;
    }
  }
  return item instanceof DataView ? item.buffer : null;
}
