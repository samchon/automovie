import {
  AutoMovieGeometryPlainContentOperations as Plain,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type { IAutoMovieCompilerDependency } from "@automovie/interface";

import type { IEdge } from "./IEdge";
import type { IInputEdge } from "./IInputEdge";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import type { IRoot } from "./inputs/IRoot";

/** Defense-in-depth check that an installation string carries no process-local token. */
const EPHEMERAL_TOKEN: RegExp = /(?:^|[,=:])[ro]:\d/u;

/**
 * Compute the deterministic cross-process content dependency digest of a
 * compiled `IRecord` from its already-tracked `edges`, `lent` invariant
 * children, query name, and canonical input `version`.
 *
 * Memoized on `record.depCache` per `(store.stamps, record.trace)` so repeated
 * traces within the same edition answer in O(1) without re-walking edges or
 * re-serializing declarations, and invalidated automatically on any edit.
 */
export function dependencyOfRecord(
  store: IStore,
  record: IRecord,
  active: Set<IRecord> = new Set(),
): IAutoMovieCompilerDependency {
  const cached = record.depCache;
  if (
    cached !== undefined &&
    cached.stamp === store.stamps &&
    cached.trace === record.trace
  ) {
    return { complete: cached.complete, digest: cached.digest };
  }
  if (!store.providerIdentity.complete) {
    return cache(store, record, false, null);
  }
  if (EPHEMERAL_TOKEN.test(record.installation)) {
    return cache(store, record, false, null);
  }
  if (active.has(record)) {
    return { complete: true, digest: `cycle:${record.query.name}:${record.version}` };
  }
  active.add(record);
  try {
    const edgeTokens: unknown[] = [];
    for (let i: number = 0; i < record.edges.length; ++i) {
      const edge: IEdge = record.edges[i]!;
      if (edge.type === "input") {
        edgeTokens.push([
          "i",
          edge.collection,
          edge.id ?? null,
          serializePath(edge.path),
          edge.mode,
          edge.digest ?? null,
          serializeInner(edge.inner),
        ]);
      } else {
        const childDep: IAutoMovieCompilerDependency = dependencyOfRecord(
          store,
          edge.record,
          active,
        );
        if (!childDep.complete || childDep.digest === null) {
          return cache(store, record, false, null);
        }
        edgeTokens.push(["r", childDep.digest, serializeInner(edge.inner)]);
      }
    }
    const lentDigests: string[] = [];
    for (let i: number = 0; i < record.lent.length; ++i) {
      const lentDep: IAutoMovieCompilerDependency = dependencyOfRecord(
        store,
        record.lent[i]!,
        active,
      );
      if (!lentDep.complete || lentDep.digest === null) {
        return cache(store, record, false, null);
      }
      lentDigests.push(lentDep.digest);
    }
    lentDigests.sort(AutoMovieGeometryText.compareCodeUnits);
    const digest: string = Plain.digestPlainContent([
      record.query.name,
      record.installation,
      record.version,
      record.edges.length > 0 ? 1 : 0,
      edgeTokens,
      lentDigests,
    ]);
    return cache(store, record, true, digest);
  } finally {
    active.delete(record);
  }
}

function cache(
  store: IStore,
  record: IRecord,
  complete: boolean,
  digest: string | null,
): IAutoMovieCompilerDependency {
  record.depCache = {
    stamp: store.stamps,
    trace: record.trace,
    complete,
    digest,
  };
  return { complete, digest };
}

function serializePath(path: IInputEdge["path"]): readonly (string | number)[] {
  const out: (string | number)[] = [];
  for (let i: number = 0; i < path.length; ++i) {
    const step = path[i]!;
    if (typeof step === "object") out.push(`#${step.id}`);
    else out.push(step);
  }
  return out;
}

function serializeInner(inner: readonly IRoot[]): readonly (readonly [string, string])[] {
  if (inner.length === 0) return EMPTY_INNER;
  const out: (readonly [string, string])[] = [];
  for (let i: number = 0; i < inner.length; ++i) {
    const root: IRoot = inner[i]!;
    out.push([root.key, root.content]);
  }
  return out;
}

const EMPTY_INNER: readonly (readonly [string, string])[] = [];
