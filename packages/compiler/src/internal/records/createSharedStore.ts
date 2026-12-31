import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";

import type { IAutoMovieCompilerJobRequest } from "../../session";
import { GENERATOR_SOURCE } from "./GENERATOR_SOURCE";
import type { IAnswer } from "./IAnswer";
import type { ICharge } from "./ICharge";
import type { ISharedStore } from "./ISharedStore";
import { SHARED_STORE } from "./SHARED_STORE";
import { generatorInstallation } from "./generatorInstallation";
import { storageOf } from "./storageOf";

/**
 * Default 256 MiB (`2^28` bytes) budget for a caller-owned shared invariant store:
 * one quarter of the `2^30`-byte default single-session capacity in `createStore`,
 * leaving room for active session heaps when multiple sessions share one store.
 */
const DEFAULT_CAPACITY: number = 268_435_456;

/**
 * Create a caller-owned bounded shared store for pure invariant compiler queries
 * (`edges.length === 0`).
 *
 * An entry belongs to the caller and stays until `close()`, because it is right for every
 * session. All entries are partitioned by `version` plus any session bundle digest. One that
 * does not fit into what is left of `capacity` is not stored and leaves the others untouched;
 * `capacity: 0` disables retention.
 *
 * @reference [Salsa](https://github.com/salsa-rs/salsa): durability-gated cross-session
 *   sharing of invariant query results.
 */
export function createSharedStore(
  props: IAutoMovieCompilerSharedStore.IProps = {},
): ISharedStore {
  const capacity: number = props.capacity ?? DEFAULT_CAPACITY;
  if (
    capacity < 0 ||
    (capacity !== Infinity && !Number.isSafeInteger(capacity))
  )
    throw new RangeError("Expected a nonnegative byte capacity");
  const version: string = props.version ?? "";
  const entries = new Map<string, { readonly answer: IAnswer; readonly loanTrace?: string | null }>();
  /** The objects that hold the bytes of the answers. One that several of them hold counts once. */
  const charged = new Map<object, number>();
  /** Per-store identities for custom generator objects and model factory functions. */
  let tokens: WeakMap<object, number> = new WeakMap();
  let nextToken: number = 0;
  let bytes: number = 0;
  let closed: boolean = false;

  function tokenOf(item: object): number {
    let token: number | undefined = tokens.get(item);
    if (token === undefined) {
      token = ++nextToken;
      tokens.set(item, token);
    }
    return token;
  }

  function encodeKind(item: unknown): string {
    if ((item !== null && typeof item === "object") || typeof item === "function")
      return `r:${tokenOf(item)}`;
    return `p:${String(item)}`;
  }

  function encodeGenerator(item: unknown): string {
    if (item !== null && typeof item === "object") {
      const scope: string | undefined = generatorInstallation([item]);
      if (scope !== undefined) return scope.slice(2);
      const source = GENERATOR_SOURCE in item ? item[GENERATOR_SOURCE] : undefined;
      return `r:${tokenOf(typeof source === "object" && source !== null ? source : item)}`;
    }
    if (typeof item === "function") return `r:${tokenOf(item)}`;
    return `p:${String(item)}`;
  }

  function encodeFactory(value: unknown, active: Set<object>): string | undefined {
    if (value === null) return "null";
    switch (typeof value) {
      case "undefined":
        return undefined;
      case "boolean":
        return `b:${value}`;
      case "number":
        return Object.is(value, -0) ? "n:-0" : `n:${value}`;
      case "bigint":
        return `i:${value}`;
      case "string":
        return `s:${value.length}:${value}`;
      case "function":
        return `o:${tokenOf(value)}`;
      case "symbol":
        return `y:${String(value)}`;
      case "object": {
        if (active.has(value)) return `o:${tokenOf(value)}`;
        if (Array.isArray(value)) {
          const ownKeys: (string | symbol)[] = Reflect.ownKeys(value);
          if (ownKeys.length > value.length + 1) return `o:${tokenOf(value)}`;
          active.add(value);
          const items: string[] = new Array<string>(value.length);
          for (let i: number = 0; i < value.length; ++i) {
            const desc: PropertyDescriptor | undefined =
              Object.getOwnPropertyDescriptor(value, i);
            if (desc !== undefined && (!desc.enumerable || !("value" in desc))) {
              active.delete(value);
              return `o:${tokenOf(value)}`;
            }
            items[i] = desc === undefined
              ? "u"
              : (encodeFactory(desc.value, active) ?? "u");
          }
          active.delete(value);
          return `[${items.length}:${items.join(",")}]`;
        }
        const proto: unknown = Object.getPrototypeOf(value);
        if (proto !== Object.prototype && proto !== null)
          return `o:${tokenOf(value)}`;
        const ownKeys: (string | symbol)[] = Reflect.ownKeys(value);
        const keys: string[] = [];
        const values: Map<string, unknown> = new Map();
        for (let i: number = 0; i < ownKeys.length; ++i) {
          const key: string | symbol = ownKeys[i]!;
          if (typeof key === "symbol") return `o:${tokenOf(value)}`;
          const desc: PropertyDescriptor | undefined =
            Object.getOwnPropertyDescriptor(value, key);
          if (desc === undefined || !desc.enumerable || !("value" in desc))
            return `o:${tokenOf(value)}`;
          keys.push(key);
          values.set(key, desc.value);
        }
        keys.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
        active.add(value);
        const entries: string[] = [];
        for (let i: number = 0; i < keys.length; ++i) {
          const key: string = keys[i]!;
          const encoded: string | undefined = encodeFactory(values.get(key), active);
          if (encoded !== undefined)
            entries.push(`${key.length}:${key}=${encoded}`);
        }
        active.delete(value);
        return entries.length === 0 ? undefined : `{${entries.join(",")}}`;
      }
    }
  }

  function identify(
    generators?: readonly unknown[],
    modelFactories?: object,
    environmentKinds?: ReadonlyMap<string, unknown>,
  ): string {
    const hasGenerators: boolean = generators !== undefined && generators.length > 0;
    const encodedFactories: string | undefined = modelFactories === undefined
      ? undefined
      : encodeFactory(modelFactories, new Set());
    const hasKinds: boolean = environmentKinds !== undefined && environmentKinds.size > 0;
    if (!hasGenerators && encodedFactories === undefined && !hasKinds) return "";
    const parts: string[] = [];
    if (hasGenerators)
      parts.push(`g:${generators!.map(encodeGenerator).join(",")}`);
    if (encodedFactories !== undefined)
      parts.push(`f:${encodedFactories}`);
    if (hasKinds) {
      const kindKeys: string[] = [...environmentKinds!.keys()].sort((a, b) =>
        a < b ? -1 : a > b ? 1 : 0,
      );
      parts.push(
        `k:${kindKeys
          .map((name) => `${name.length}:${name}=${encodeKind(environmentKinds!.get(name))}`)
          .join(",")}`,
      );
    }
    return parts.join("|");
  }

  function compositeKey(
    name: string,
    codeVersion: string,
    inputVersion: string,
    installation: string = "",
  ): string {
    return `${name.length}:${name}|${version.length}:${version}|${codeVersion.length}:${codeVersion}|${installation.length}:${installation}|${inputVersion}`;
  }

  function read(
    name: string,
    codeVersion: string,
    inputVersion: string,
    installation: string = "",
  ): { readonly answer: IAnswer; readonly loanTrace?: string | null } | undefined {
    return entries.get(
      compositeKey(name, codeVersion, inputVersion, installation),
    );
  }

  function write(
    name: string,
    codeVersion: string,
    inputVersion: string,
    answer: IAnswer,
    owners: ReadonlyMap<object, number>,
    installation: string = "",
    loanTrace?: string | null,
    charges?: ReadonlyMap<object, ICharge>,
    trial?: IAutoMovieCompilerJobRequest.ITrial,
    onShare?: (owner: object, bytes: number) => void,
  ): void {
    if (closed || capacity === 0) return;
    const key: string = compositeKey(
      name,
      codeVersion,
      inputVersion,
      installation,
    );
    trial?.debit("dependencies");
    if (entries.has(key)) return;
    let added: number = key.length > INLINE_KEY_LIMIT ? 2 * key.length : 0;
    if (loanTrace) added += 2 * loanTrace.length;
    const incoming = new Set<object>();
    if (charges) {
      for (const [, size] of storageOf(charges, owners, incoming, charged, trial)) {
        added += size;
        if (added > capacity - bytes) return;
      }
    } else for (const [owner, size] of owners) {
      trial?.debit("dependencies");
      if (!charged.has(owner)) {
        incoming.add(owner);
        added += size;
        if (added > capacity - bytes) return;
      }
    }
    // Every new address needs a slot, even with entirely shared storage.
    added = Math.max(MIN_ENTRY_BYTES, added);
    if (added > capacity - bytes) return;
    trial?.debit("operations", incoming.size);
    for (const owner of incoming) {
      const size = owners.get(owner) ?? charges?.get(owner)?.bytes ?? 0;
      charged.set(owner, size);
      onShare?.(owner, size);
    }
    bytes += added;
    entries.set(key, { answer, loanTrace });
  }

  function close(): void {
    closed = true;
    entries.clear();
    charged.clear();
    tokens = new WeakMap();
    nextToken = 0;
    bytes = 0;
  }

  return {
    get capacity(): number {
      return capacity;
    },
    get version(): string {
      return version;
    },
    get bytes(): number {
      return bytes;
    },
    get size(): number {
      return entries.size;
    },
    close,
    [SHARED_STORE]: {
      owner: Object.freeze({}),
      sizeOf: (owner) => charged.get(owner) ?? 0,
      identify,
      read,
      write,
    },
  };
}

/**
 * Minimum charge per stored entry, 8 bytes (one 64-bit reference slot), so even
 * zero-byte scalar answers consume budget and cannot grow unboundedly under a finite
 * capacity.
 */
const MIN_ENTRY_BYTES: number = 8;

/** Maximum composite key code units carried inside the base entry charge before charging key bytes explicitly. */
const INLINE_KEY_LIMIT: number = 128;
