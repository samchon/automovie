import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type { IPhysicalReleaseReceiptIndex } from "./IPhysicalReleaseReceiptIndex";
import type { IPhysicalReleaseReceiptIndexIndexedRelease } from "./IPhysicalReleaseReceiptIndexIndexedRelease";
import { PHYSICAL_RELEASE_RECEIPT_INDEX_NO_RELEASE } from "./PHYSICAL_RELEASE_RECEIPT_INDEX_NO_RELEASE";
import type { PreparePhysicalReleaseSampler } from "./PreparePhysicalReleaseSampler";
import { preparePhysicalContactRelease } from "./preparePhysicalContactRelease";
import { releasePhysicalTrackingTarget } from "./releasePhysicalTrackingTarget";

/** Bind ordered solver receipts and retain current-frame qualification until the next frame. */
export function preparePhysicalReleaseReceiptIndex(
  bodies: readonly IAutoMoviePhysicalSimulationInput.IBody[],
  prefix: readonly IAutoMovieContactReceipt[],
): IPhysicalReleaseReceiptIndex | undefined {
  const entries: Map<string, IPhysicalReleaseReceiptIndexIndexedRelease> = new Map();
  const policies: Map<IAutoMovieContactReceipt, readonly IPhysicalReleaseReceiptIndexIndexedRelease[]> =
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
  ): readonly IPhysicalReleaseReceiptIndexIndexedRelease[] {
    const found: readonly IPhysicalReleaseReceiptIndexIndexedRelease[] | undefined = policies.get(
      receipt,
    );
    if (found !== undefined) return found;
    const a: IPhysicalReleaseReceiptIndexIndexedRelease | undefined = entries.get(
      receipt.a.body,
    );
    const b: IPhysicalReleaseReceiptIndexIndexedRelease | undefined = entries.get(
      receipt.b.body,
    );
    if (a === undefined && b === undefined)
      return PHYSICAL_RELEASE_RECEIPT_INDEX_NO_RELEASE;
    const active: IPhysicalReleaseReceiptIndexIndexedRelease[] = [];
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
      const found: readonly IPhysicalReleaseReceiptIndexIndexedRelease[] = matches(receipt);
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
    prepare(body): ReturnType<PreparePhysicalReleaseSampler> {
      const entry: IPhysicalReleaseReceiptIndexIndexedRelease | undefined = entries.get(body);
      if (entry === undefined) return undefined;
      return (target, _contacts, t, before) => {
        const released: boolean =
          before ||
          entry.completed <= t ||
          (entry.pendingTime <= t && entry.pending.size !== 0);
        return {
          target: released ? releasePhysicalTrackingTarget(target) : target,
          released,
        };
      };
    },
  };
}
