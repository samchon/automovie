import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionBandProfile,
  IAutoMovieConstructionContinuation,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieConstructionPortLoop,
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionTrim,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanConstructionClusterCache } from "./IHumanConstructionClusterCache";

interface IBoundedLru<V> {
  get(key: string): V | undefined;
  set(key: string, value: V): void;
  clear(): void;
  size(): number;
}

interface IStoredMouthCut {
  readonly detachedNode: IAutoMovieConstructionNode;
  readonly sacPart: IAutoMovieViewPart;
  readonly sacLoft: IAutoMovieViewLoft.IResult | undefined;
  readonly mouth:
    | IAutoMovieHumanMouthConstruction.IOutput
    | { readonly mouth: IAutoMovieHumanOralAnatomy };
}

interface IStoredEyeCut {
  readonly detachedNode: IAutoMovieConstructionNode;
  readonly positivePart: IAutoMovieViewPart;
  readonly positiveLoft: IAutoMovieViewLoft.IResult | undefined;
  readonly negativePart: IAutoMovieViewPart;
  readonly negativeLoft: IAutoMovieViewLoft.IResult | undefined;
}

const DEFAULT_MAX_LEAF_ENTRIES: number = 128;
const DEFAULT_MAX_NAIL_ENTRIES: number = 64;
const DEFAULT_MAX_ROOT_REGISTER_ENTRIES: number = 64;
const DEFAULT_MAX_TWIN_ENTRIES: number = 64;
const DEFAULT_MAX_TRUNK_LOFT_ENTRIES: number = 32;
const DEFAULT_MAX_HEAD_CUT_ENTRIES: number = 16;

const DETACHED_HOST_SENTINEL: IAutoMovieConstructionNode = {
  type: "source",
  name: "__detached_cluster_host__",
  source: "__detached_cluster_host__",
};

/**
 * Create a caller-owned bounded canonical cluster cache for repeat-edit
 * `AutoMovieHumanF1.constructionFrom` calls (#5146).
 *
 * All entries live solely inside the returned handle (no process-global
 * retention), evict deterministically by per-category LRU capacity, key plain
 * geometric inputs by lossless canonical values (distinguishing `-0`, `NaN`,
 * and `+/-Infinity`), and key opaque `family.native` closures strictly by
 * object identity so distinct native laws never collide.
 */
export function createHumanConstructionClusterCache(
  options?: IHumanConstructionClusterCache.IOptions,
): IHumanConstructionClusterCache {
  const leaves: IBoundedLru<IHumanConstructionClusterCache.ILeafEntry> =
    createBoundedLru<IHumanConstructionClusterCache.ILeafEntry>(
      normalizeCapacity(options?.maxLeafEntries, DEFAULT_MAX_LEAF_ENTRIES),
    );
  const nails: IBoundedLru<IAutoMovieHumanConicLoft.IFamily> =
    createBoundedLru<IAutoMovieHumanConicLoft.IFamily>(
      normalizeCapacity(options?.maxNailEntries, DEFAULT_MAX_NAIL_ENTRIES),
    );
  const rootRegisters: IBoundedLru<IAutoMovieHumanConicLoft.IFamily> =
    createBoundedLru<IAutoMovieHumanConicLoft.IFamily>(
      normalizeCapacity(
        options?.maxRootRegisterEntries,
        DEFAULT_MAX_ROOT_REGISTER_ENTRIES,
      ),
    );
  const twins: IBoundedLru<IAutoMovieHumanConicLoft.IFamily> =
    createBoundedLru<IAutoMovieHumanConicLoft.IFamily>(
      normalizeCapacity(options?.maxTwinEntries, DEFAULT_MAX_TWIN_ENTRIES),
    );
  const trunkLofts: IBoundedLru<IAutoMovieViewLoft.IResult> =
    createBoundedLru<IAutoMovieViewLoft.IResult>(
      normalizeCapacity(
        options?.maxTrunkLoftEntries,
        DEFAULT_MAX_TRUNK_LOFT_ENTRIES,
      ),
    );
  const mouthCuts: IBoundedLru<IStoredMouthCut> =
    createBoundedLru<IStoredMouthCut>(
      normalizeCapacity(
        options?.maxHeadCutEntries,
        DEFAULT_MAX_HEAD_CUT_ENTRIES,
      ),
    );
  const eyeCuts: IBoundedLru<IStoredEyeCut> = createBoundedLru<IStoredEyeCut>(
    normalizeCapacity(options?.maxHeadCutEntries, DEFAULT_MAX_HEAD_CUT_ENTRIES),
  );

  const opaqueTokens: WeakMap<object, number> = new WeakMap<object, number>();
  let nextOpaqueToken: number = 1;

  function opaqueTokenOf(obj: object): string {
    let token: number | undefined = opaqueTokens.get(obj);
    if (token === undefined) {
      token = nextOpaqueToken;
      nextOpaqueToken += 1;
      opaqueTokens.set(obj, token);
    }
    return `@ref:${token}`;
  }

  function serialize(value: unknown, seen: Set<object>): string {
    if (value === null) return "null";
    const kind: string = typeof value;
    if (kind === "undefined") return "undef";
    if (kind === "boolean") return value === true ? "t" : "f";
    if (kind === "number") return serializeNumber(value as number);
    if (kind === "string") {
      const text: string = value as string;
      return `str:${text.length}:${text}`;
    }
    if (kind === "bigint") return `big:${(value as bigint).toString()}`;
    if (kind === "symbol") return `sym:${String(value)}`;
    if (kind === "function") return opaqueTokenOf(value as object);

    const obj: object = value as object;
    if (Array.isArray(obj)) {
      if (seen.has(obj)) return `@cycle:${opaqueTokenOf(obj)}`;
      seen.add(obj);
      const parts: string[] = new Array<string>(obj.length);
      for (let i: number = 0; i < obj.length; ++i)
        parts[i] = serialize(obj[i], seen);
      seen.delete(obj);
      return `arr:${obj.length}[${parts.join(",")}]`;
    }
    if (ArrayBuffer.isView(obj)) {
      if (
        obj instanceof Float64Array ||
        obj instanceof Float32Array ||
        obj instanceof Int32Array ||
        obj instanceof Uint32Array ||
        obj instanceof Int16Array ||
        obj instanceof Uint16Array ||
        obj instanceof Int8Array ||
        obj instanceof Uint8Array ||
        obj instanceof Uint8ClampedArray
      ) {
        const parts: string[] = new Array<string>(obj.length);
        for (let i: number = 0; i < obj.length; ++i)
          parts[i] = serializeNumber(obj[i]!);
        return `ta:${obj.constructor.name}:${obj.length}[${parts.join(",")}]`;
      }
      return opaqueTokenOf(obj);
    }
    if (!isPlainObject(obj)) return opaqueTokenOf(obj);
    if (seen.has(obj)) return `@cycle:${opaqueTokenOf(obj)}`;
    seen.add(obj);
    const record: Record<string, unknown> = obj as Record<string, unknown>;
    const keys: string[] = Object.keys(record).sort(
      (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0),
    );
    const entries: string[] = [];
    for (let i: number = 0; i < keys.length; ++i) {
      const k: string = keys[i]!;
      const v: unknown = record[k];
      if (v === undefined) continue;
      const serializedValue: string =
        k === "native" && v !== null && typeof v === "object"
          ? opaqueTokenOf(v)
          : serialize(v, seen);
      entries.push(`${k.length}:${k}=${serializedValue}`);
    }
    seen.delete(obj);
    return `obj:${entries.length}{${entries.join(",")}}`;
  }

  return {
    keyOf(value: unknown): string {
      return serialize(value, new Set<object>());
    },

    getNail(key: string): IAutoMovieHumanConicLoft.IFamily | undefined {
      const cached: IAutoMovieHumanConicLoft.IFamily | undefined =
        nails.get(key);
      return cached === undefined ? undefined : cloneFamily(cached);
    },
    setNail(key: string, family: IAutoMovieHumanConicLoft.IFamily): void {
      nails.set(key, cloneFamily(family));
    },

    getRootRegister(key: string): IAutoMovieHumanConicLoft.IFamily | undefined {
      const cached: IAutoMovieHumanConicLoft.IFamily | undefined =
        rootRegisters.get(key);
      return cached === undefined ? undefined : cloneFamily(cached);
    },
    setRootRegister(
      key: string,
      family: IAutoMovieHumanConicLoft.IFamily,
    ): void {
      rootRegisters.set(key, cloneFamily(family));
    },

    getTwin(key: string): IAutoMovieHumanConicLoft.IFamily | undefined {
      const cached: IAutoMovieHumanConicLoft.IFamily | undefined =
        twins.get(key);
      return cached === undefined ? undefined : cloneFamily(cached);
    },
    setTwin(key: string, family: IAutoMovieHumanConicLoft.IFamily): void {
      twins.set(key, cloneFamily(family));
    },

    getLeaf(
      key: string,
    ): IHumanConstructionClusterCache.ILeafEntry | undefined {
      return leaves.get(key);
    },
    setLeaf(
      key: string,
      entry: IHumanConstructionClusterCache.ILeafEntry,
    ): void {
      leaves.set(key, entry);
    },

    getTrunkLoft(key: string): IAutoMovieViewLoft.IResult | undefined {
      return trunkLofts.get(key);
    },
    setTrunkLoft(key: string, loft: IAutoMovieViewLoft.IResult): void {
      trunkLofts.set(key, loft);
    },

    getMouthCut(
      key: string,
      host: IAutoMovieConstructionNode,
    ): IHumanConstructionClusterCache.IMouthCutHit | undefined {
      const cached: IStoredMouthCut | undefined = mouthCuts.get(key);
      if (cached === undefined) return undefined;
      return {
        node: rebindNodeChain(cached.detachedNode, host),
        sacPart: cached.sacPart,
        sacLoft: cached.sacLoft,
        mouth: structuredClone(cached.mouth),
      };
    },
    setMouthCut(
      key: string,
      node: IAutoMovieConstructionNode,
      previousHost: IAutoMovieConstructionNode,
      sacPart: IAutoMovieViewPart,
      sacLoft: IAutoMovieViewLoft.IResult | undefined,
      mouth:
        | IAutoMovieHumanMouthConstruction.IOutput
        | { readonly mouth: IAutoMovieHumanOralAnatomy },
    ): void {
      mouthCuts.set(key, {
        detachedNode: detachNodeChain(node, previousHost),
        sacPart,
        sacLoft,
        mouth: structuredClone(mouth),
      });
    },

    getEyeCut(
      key: string,
      host: IAutoMovieConstructionNode,
    ): IHumanConstructionClusterCache.IEyeCutHit | undefined {
      const cached: IStoredEyeCut | undefined = eyeCuts.get(key);
      if (cached === undefined) return undefined;
      return {
        node: rebindNodeChain(cached.detachedNode, host),
        positivePart: cached.positivePart,
        positiveLoft: cached.positiveLoft,
        negativePart: cached.negativePart,
        negativeLoft: cached.negativeLoft,
      };
    },
    setEyeCut(
      key: string,
      node: IAutoMovieConstructionNode,
      previousHost: IAutoMovieConstructionNode,
      positivePart: IAutoMovieViewPart,
      positiveLoft: IAutoMovieViewLoft.IResult | undefined,
      negativePart: IAutoMovieViewPart,
      negativeLoft: IAutoMovieViewLoft.IResult | undefined,
    ): void {
      eyeCuts.set(key, {
        detachedNode: detachNodeChain(node, previousHost),
        positivePart,
        positiveLoft,
        negativePart,
        negativeLoft,
      });
    },

    clear(): void {
      leaves.clear();
      nails.clear();
      rootRegisters.clear();
      twins.clear();
      trunkLofts.clear();
      mouthCuts.clear();
      eyeCuts.clear();
    },

    stats(): IHumanConstructionClusterCache.IStats {
      return {
        leaves: leaves.size(),
        nails: nails.size(),
        rootRegisters: rootRegisters.size(),
        twins: twins.size(),
        trunkLofts: trunkLofts.size(),
        mouthCuts: mouthCuts.size(),
        eyeCuts: eyeCuts.size(),
      };
    },
  };
}

function normalizeCapacity(
  value: number | undefined,
  fallback: number,
): number {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 0)
    throw new Error(
      `clusterCache: capacity must be a non-negative integer, got ${value}`,
    );
  return value;
}

function createBoundedLru<V>(capacity: number): IBoundedLru<V> {
  const map: Map<string, V> = new Map<string, V>();
  return {
    get(key: string): V | undefined {
      if (!map.has(key)) return undefined;
      const value: V = map.get(key)!;
      map.delete(key);
      map.set(key, value);
      return value;
    },
    set(key: string, value: V): void {
      if (capacity === 0) return;
      if (map.has(key)) {
        map.delete(key);
      } else if (map.size >= capacity) {
        const oldestKey: string | undefined = map.keys().next().value;
        if (oldestKey !== undefined) map.delete(oldestKey);
      }
      map.set(key, value);
    },
    clear(): void {
      map.clear();
    },
    size(): number {
      return map.size;
    },
  };
}

function serializeNumber(value: number): string {
  if (Number.isNaN(value)) return "num:NaN";
  if (Object.is(value, -0)) return "num:-0";
  if (value === Infinity) return "num:Inf";
  if (value === -Infinity) return "num:-Inf";
  return `num:${String(value)}`;
}

function isPlainObject(value: object): boolean {
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function cloneFamily(
  family: IAutoMovieHumanConicLoft.IFamily,
): IAutoMovieHumanConicLoft.IFamily {
  const { native, ...plain }: IAutoMovieHumanConicLoft.IFamily = family;
  const cloned: IAutoMovieHumanConicLoft.IFamily = structuredClone(plain);
  return native === undefined ? cloned : { ...cloned, native };
}

function clonePortLoop(
  loop: IAutoMovieConstructionPortLoop,
): IAutoMovieConstructionPortLoop {
  return {
    centre: { station: loop.centre.station, phase: loop.centre.phase },
    semi: {
      stationMetres: loop.semi.stationMetres,
      phaseRadians: loop.semi.phaseRadians,
    },
    sense: loop.sense,
    ...(loop.shape === undefined ? {} : { shape: [...loop.shape] }),
    ...(loop.shapeSampling === undefined
      ? {}
      : { shapeSampling: loop.shapeSampling }),
    ...(loop.bend === undefined ? {} : { bend: [...loop.bend] }),
  };
}

function cloneBandProfiles(
  profiles: readonly IAutoMovieConstructionBandProfile[],
): IAutoMovieConstructionBandProfile[] {
  return profiles.map(
    (
      profile: IAutoMovieConstructionBandProfile,
    ): IAutoMovieConstructionBandProfile => ({
      ...profile,
      knots: profile.knots.map(([share, depth]: [number, number]): [
        number,
        number,
      ] => [share, depth]),
    }),
  );
}

function cloneSubtreePlain(
  node: IAutoMovieConstructionNode,
): IAutoMovieConstructionNode {
  if (node.type === "source") return { ...node };
  return structuredClone(node);
}

function clonePortWithHost(
  node: IAutoMovieConstructionPort,
  host: IAutoMovieConstructionNode,
): IAutoMovieConstructionPort {
  return {
    ...node,
    host,
    loop: clonePortLoop(node.loop),
    part: cloneSubtreePlain(node.part),
    ...(node.crease === undefined
      ? {}
      : {
          crease: [
            node.crease[0],
            node.crease[1],
            node.crease[2],
          ] as AutoMovieVector3Tuple,
        }),
    ...(node.rails === undefined ? {} : { rails: [...node.rails] }),
    ...(node.profiles === undefined
      ? {}
      : { profiles: cloneBandProfiles(node.profiles) }),
    ...(node.collar === undefined ? {} : { collar: [...node.collar] }),
  };
}

function detachNodeChain(
  node: IAutoMovieConstructionNode,
  previousHost: IAutoMovieConstructionNode,
): IAutoMovieConstructionNode {
  if (node === previousHost) return DETACHED_HOST_SENTINEL;
  if (node.type === "port") {
    return clonePortWithHost(node, detachNodeChain(node.host, previousHost));
  }
  if (node.type === "join") {
    const cloned: IAutoMovieConstructionJoin = {
      ...structuredClone({ ...node, host: DETACHED_HOST_SENTINEL }),
      host: detachNodeChain(node.host, previousHost),
    };
    return cloned;
  }
  if (node.type === "continue") {
    const cloned: IAutoMovieConstructionContinuation = {
      ...structuredClone({ ...node, host: DETACHED_HOST_SENTINEL }),
      host: detachNodeChain(node.host, previousHost),
    };
    return cloned;
  }
  if (node.type === "split") {
    const cloned: IAutoMovieConstructionSplit = {
      ...structuredClone({ ...node, host: DETACHED_HOST_SENTINEL }),
      host: detachNodeChain(node.host, previousHost),
    };
    return cloned;
  }
  if (node.type === "trim") {
    const cloned: IAutoMovieConstructionTrim = {
      ...structuredClone({ ...node, host: DETACHED_HOST_SENTINEL }),
      host: detachNodeChain(node.host, previousHost),
    };
    return cloned;
  }
  throw new Error(
    "clusterCache: construction chain does not attach to previousHost",
  );
}

function rebindNodeChain(
  detached: IAutoMovieConstructionNode,
  nextHost: IAutoMovieConstructionNode,
): IAutoMovieConstructionNode {
  if (detached === DETACHED_HOST_SENTINEL) return nextHost;
  if (detached.type === "port") {
    return clonePortWithHost(
      detached,
      rebindNodeChain(detached.host, nextHost),
    );
  }
  if (detached.type === "join") {
    const cloned: IAutoMovieConstructionJoin = {
      ...structuredClone({ ...detached, host: DETACHED_HOST_SENTINEL }),
      host: rebindNodeChain(detached.host, nextHost),
    };
    return cloned;
  }
  if (detached.type === "continue") {
    const cloned: IAutoMovieConstructionContinuation = {
      ...structuredClone({ ...detached, host: DETACHED_HOST_SENTINEL }),
      host: rebindNodeChain(detached.host, nextHost),
    };
    return cloned;
  }
  if (detached.type === "split") {
    const cloned: IAutoMovieConstructionSplit = {
      ...structuredClone({ ...detached, host: DETACHED_HOST_SENTINEL }),
      host: rebindNodeChain(detached.host, nextHost),
    };
    return cloned;
  }
  if (detached.type === "trim") {
    const cloned: IAutoMovieConstructionTrim = {
      ...structuredClone({ ...detached, host: DETACHED_HOST_SENTINEL }),
      host: rebindNodeChain(detached.host, nextHost),
    };
    return cloned;
  }
  throw new Error("clusterCache: detached chain missing sentinel host");
}
