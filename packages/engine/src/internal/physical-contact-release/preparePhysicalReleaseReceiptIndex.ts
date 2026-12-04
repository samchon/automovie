import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalTracking } from "../../physics/AutoMovieEnginePhysicalTracking";
import { preparePhysicalContactRelease } from "./preparePhysicalContactRelease";

/** Bind native release policies once to the solver's ordered receipt prefix. */
export function preparePhysicalReleaseReceiptIndex(
  bodies: readonly IAutoMoviePhysicalSimulationInput.IBody[],
  prefix: readonly IAutoMovieContactReceipt[],
): IPhysicalReleaseReceiptIndex | undefined {
  const entries: Map<string, IIndexedRelease> = new Map();
  const policies: Map<IAutoMovieContactReceipt, readonly IIndexedRelease[]> =
    new Map();
  for (const body of bodies) {
    const policy: ReturnType<typeof preparePhysicalContactRelease> =
      preparePhysicalContactRelease(body);
    if (policy !== undefined)
      entries.set(body.id, {
        policy,
        completed: Infinity,
        pendingTime: -Infinity,
        pending: new Set(),
      });
  }
  if (entries.size === 0) return undefined;

  function matches(
    receipt: IAutoMovieContactReceipt,
  ): readonly IIndexedRelease[] {
    const found: readonly IIndexedRelease[] | undefined = policies.get(receipt);
    if (found !== undefined) return found;
    const a: IIndexedRelease | undefined = entries.get(receipt.a.body);
    const b: IIndexedRelease | undefined = entries.get(receipt.b.body);
    if (a === undefined && b === undefined) return NO_RELEASE;
    const active: IIndexedRelease[] = [];
    if (a?.policy.matches(receipt)) active.push(a);
    if (b !== a && b?.policy.matches(receipt)) active.push(b);
    policies.set(receipt, active);
    return active;
  }

  for (const receipt of prefix)
    for (const entry of matches(receipt)) {
      const samples: IAutoMovieContactReceipt.ISample[] | undefined = receipt.samples;
      if (samples === undefined) {
        if (entry.policy.qualifies(receipt, undefined))
          entry.completed = Math.min(entry.completed, receipt.start);
      } else
        for (const sample of samples) {
          if (sample.start >= entry.completed) break;
          if (entry.policy.qualifies(receipt, sample)) {
            entry.completed = sample.start;
            break;
          }
        }
    }

  return {
    note(receipt): void {
      const found: readonly IIndexedRelease[] = matches(receipt);
      if (found.length === 0) return;
      const tail: IAutoMovieContactReceipt.ISample | undefined =
        receipt.samples?.at(-1);
      if (tail === undefined) return;
      for (const entry of found) {
        if (tail.start >= entry.completed) continue;
        if (tail.start !== entry.pendingTime) {
          if (entry.pending.size !== 0) {
            entry.completed = entry.pendingTime;
            entry.pending.clear();
            continue;
          }
          entry.pendingTime = tail.start;
        }
        // Merge can still update the current frame's tail; only the next
        // frame makes it immutable. Retain exactly the current qualification.
        if (entry.policy.qualifies(receipt, tail)) entry.pending.add(receipt);
        else entry.pending.delete(receipt);
      }
    },
    prepare(body): IndexedSampler | undefined {
      const entry: IIndexedRelease | undefined = entries.get(body);
      if (entry === undefined) return undefined;
      return (target, _contacts, t, before) => {
        const released: boolean =
          before ||
          entry.completed <= t ||
          (entry.pendingTime <= t && entry.pending.size !== 0);
        return {
          target: released ? preparePhysicalContactRelease.physicalReleasedTarget(target) : target,
          released,
        };
      };
    },
  };
}

type IndexedSampler = ReturnType<
  typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget
>;

const NO_RELEASE: readonly IIndexedRelease[] = [];

export namespace preparePhysicalReleaseReceiptIndex {
  /** Read the native contact withdrawal sampler for a body that declares one. */
  export type PreparePhysicalReleaseSampler = (
    body: string,
  ) => IndexedSampler | undefined;
}

interface IIndexedRelease {
  policy: NonNullable<ReturnType<typeof preparePhysicalContactRelease>>;
  completed: number;
  pendingTime: number;
  pending: Set<IAutoMovieContactReceipt>;
}

interface IPhysicalReleaseReceiptIndex {
  note: (receipt: IAutoMovieContactReceipt) => void;
  prepare: preparePhysicalReleaseReceiptIndex.PreparePhysicalReleaseSampler;
}
