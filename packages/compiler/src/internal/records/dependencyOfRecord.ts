import {
  AutoMovieGeometryPlainContentOperations as Plain,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type { IAutoMovieCompilerDependency } from "@automovie/interface";

import type { IEdge } from "./IEdge";
import type { IInputEdge } from "./IInputEdge";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { chargeEdges } from "./chargeEdges";
import type { IRoot } from "./inputs/IRoot";
import { traceProjection } from "./traceProjection";
import { versionOf } from "./versionOf";
import { LOCAL_EDITION } from "./withLocalEdition";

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
  if (record.released || record.loanTrace === null) {
    return { complete: false, digest: null };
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
    const count = record.edges.length === 2 && traceProjection(record) !== record
      ? 1 : record.edges.length;
    for (let i: number = 0; i < count; ++i) {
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
          traceProjection(edge.record, record),
          active,
        );
        if (!childDep.complete || childDep.digest === null) {
          return cache(store, record, false, null);
        }
        edgeTokens.push(["r", childDep.digest, serializeInner(edge.inner)]);
      }
    }
    if (record.loanTrace === undefined && record.lent.length > 0) {
      const loans = traceLoans(store, record.lent, active);
      if (loans === null) return cache(store, record, false, null);
      record.loanTrace = loans;
      chargeEdges(store, record);
    }
    let version = record.version;
    if (record.query.key && LOCAL_EDITION in record.query.key) {
      const key = record.key.input;
      if (!Array.isArray(key)) return cache(store, record, false, null);
      version = versionOf(key[1]);
    }
    const digest: string = Plain.digestPlainContent([
      record.query.name,
      record.installation,
      version,
      record.edges.length > 0 ? 1 : 0,
      edgeTokens,
      record.loanTrace ?? [],
    ]);
    return cache(store, record, true, digest);
  } finally {
    active.delete(record);
  }
}

/** Capture values only. A planned eviction can give the same loan two addresses. */
export function traceLoans(
  store: IStore,
  children: Iterable<IRecord>,
  active: Set<IRecord> = new Set(),
): string | null {
  const distinct = new Set<string>();
  for (const child of children) {
    const dependency = dependencyOfRecord(store, child, active);
    if (!dependency.complete || dependency.digest === null) return null;
    distinct.add(dependency.digest);
  }
  return Plain.digestPlainContent([...distinct].sort(AutoMovieGeometryText.compareCodeUnits));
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
