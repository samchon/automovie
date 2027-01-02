import type { IAutoMovieCompilerDependency } from "@automovie/interface";

import type { IEdge } from "./IEdge";
import type { IRecord } from "./IRecord";
import type { IStore } from "./IStore";
import { LOCAL_EDITION } from "./LOCAL_EDITION";
import { chargeEdges } from "./chargeEdges";
import { digestContent } from "./digestContent";
import { digestLoans } from "./digestLoans";
import type { IRoot } from "./inputs/IRoot";
import { traceProjection } from "./traceProjection";
import { versionOf } from "./versionOf";

/** Unversioned object identities are local to the shared store. */
const EPHEMERAL_TOKEN: RegExp = /(?:^|[,=:])[ro]:\d/u;

/**
 * Seal the ordered read graph at the observation boundary. Only digests
 * survive release. Walk each dependency before its consumer and reject a
 * back edge or a changed child instead of identifying it by its address.
 */
export function dependencyOfRecord(
  store: IStore,
  record: IRecord,
  active: Set<IRecord> = new Set(),
): IAutoMovieCompilerDependency {
  const pending: IVisit[] = [];
  const trial = store.activeTrial;
  // A suspended parent consumes the digest directly when its child returns.
  let returned: string | undefined;
  function enter(next: IRecord): IAutoMovieCompilerDependency | undefined {
    const cached = next.depCache;
    if (cached && cached.trace === next.trace &&
        (cached.stamp === store.graphVersion || next.edges.length === 0 && cached.invariant))
      return { complete: cached.complete, digest: cached.digest };
    if (next.loanTrace === null || !store.providerIdentity.complete ||
        (!next.installation.startsWith("g:v:") && EPHEMERAL_TOKEN.test(next.installation)) ||
        active.has(next))
      return INCOMPLETE;
    // A restored invariant already has a sealed identity. Its last planned
    // use can retire the payload before its caller finishes collecting loans.
    if (next.restoredDependency !== undefined && (!next.released || next.durability === 3))
      return { complete: true, digest: next.restoredDependency };
    if (next.released) return INCOMPLETE;
    active.add(next);
    pending.push({
      record: next,
      count: next.edges.length === 2 && traceProjection(next) !== next ? 1 : next.edges.length,
      tokens: [],
      loan: 0,
    });
    return undefined;
  }

  const observed = enter(record);
  if (observed) return observed;
  try {
    while (pending.length) {
      const step: IVisit = pending[pending.length - 1]!;
      const current: IRecord = step.record;
      if (step.tokens.length < step.count) {
        if (returned === undefined) trial?.debit("dependencies");
        const edge: IEdge = current.edges[step.tokens.length]!;
        if (edge.type === "input") {
          step.tokens.push([
            "i", edge.collection, edge.id ?? null, edge.path,
            edge.mode, edge.digest ?? null, serializeInner(edge.inner),
          ]);
        } else {
          if (edge.version !== edge.record.version || edge.serial !== edge.record.serial)
            return INCOMPLETE;
          if (returned === undefined) {
            const child = enter(traceProjection(edge.record, current));
            if (!child) continue;
            if (!child.complete || child.digest === null) return INCOMPLETE;
            returned = child.digest;
          }
          step.tokens.push(["r", returned, serializeInner(edge.inner)]);
          returned = undefined;
        }
        continue;
      }
      // A sealed loan trace already names every lender, even if its live link has since been released.
      if (current.loanTrace === undefined && step.loan < current.lent.length) {
        if (returned === undefined) {
          trial?.debit("dependencies");
          const child = enter(current.lent[step.loan]!);
          if (!child) continue;
          if (!child.complete || child.digest === null) return INCOMPLETE;
          returned = child.digest;
        }
        step.loans ??= new Set();
        step.loans.add(returned);
        returned = undefined;
        ++step.loan;
        continue;
      }
      // Sealing itself is work, even if the version or digest cannot be read.
      trial?.debit("dependencies");
      if (step.loans) current.loanTrace = digestLoans(step.loans, trial);
      let version: string = current.version;
      if (current.query.key && LOCAL_EDITION in current.query.key) {
        const key = current.key.input;
        if (!Array.isArray(key)) return INCOMPLETE;
        version = versionOf(key[1]);
      } else if (version.startsWith("s:")) {
        version = versionOf(current.key.input, store);
      }
      const digest: string = digestContent([
        current.query.name, current.installation, version,
        current.edges.length > 0 ? 1 : 0, step.tokens, current.loanTrace ?? [],
      ], trial);
      current.depCache = {
        stamp: store.graphVersion, trace: current.trace, invariant: current.edges.length === 0,
        complete: true, digest,
      };
      chargeEdges(store, current);
      pending.pop();
      returned = digest;
      active.delete(current);
      if (!pending.length) return { complete: true, digest };
    }
    return INCOMPLETE;
  } finally {
    for (const step of pending) active.delete(step.record);
  }
}

interface IVisit {
  readonly record: IRecord;
  readonly count: number;
  readonly tokens: unknown[];
  loan: number;
  loans?: Set<string>;
}

const INCOMPLETE: IAutoMovieCompilerDependency = { complete: false, digest: null };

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
