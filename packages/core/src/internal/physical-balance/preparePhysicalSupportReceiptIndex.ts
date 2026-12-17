import type { IAutoMovieContactReceipt } from "@automovie/interface";

import type { IPhysicalSupportReceiptIndex } from "./IPhysicalSupportReceiptIndex";
import type { IPhysicalSupportReceiptIndexSupportReceipt } from "./IPhysicalSupportReceiptIndexSupportReceipt";

/**
 * Keep each body's recent floor episodes in receipt order for native tracking.
 * The receipt ledger remains authoritative. As with derived simulation state
 * in MuJoCo, rebuild the index from the restored prefix after restoring time
 * and solver state, so later samples from the earlier run cannot leak in.
 * https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/doc/programming/simulation.rst
 */
export function preparePhysicalSupportReceiptIndex(
  bodies: ReadonlySet<string>,
  prefix: readonly IAutoMovieContactReceipt[],
  through: number,
  dt: number,
): IPhysicalSupportReceiptIndex {
  const placed: Map<IAutoMovieContactReceipt, IPhysicalSupportReceiptIndexSupportReceipt> = new Map();
  const recent: Map<string, Set<IPhysicalSupportReceiptIndexSupportReceipt>> = new Map();
  for (const body of bodies) recent.set(body, new Set());

  function note(
    receipt: IAutoMovieContactReceipt,
    ordinal: number,
    time?: number,
  ): void {
    let entry: IPhysicalSupportReceiptIndexSupportReceipt | undefined = placed.get(
      receipt,
    );
    if (entry === undefined) {
      if (receipt.source !== "solver") return;
      const body: string | undefined =
        receipt.a.body === "floor"
          ? receipt.b.body
          : receipt.b.body === "floor"
            ? receipt.a.body
            : undefined;
      const queue: Set<IPhysicalSupportReceiptIndexSupportReceipt> | undefined =
        body === undefined ? undefined : recent.get(body);
      if (queue === undefined) return;
      entry = { receipt, ordinal, queue };
      placed.set(receipt, entry);
    }
    if (time !== undefined) {
      const tail: IAutoMovieContactReceipt.ISample | undefined =
        receipt.samples?.at(-1);
      if (tail === undefined || (tail.start <= time && time > tail.end + dt))
        return;
    }
    entry.queue.add(entry);
  }

  function read(
    body: string,
    time: number,
  ): readonly IAutoMovieContactReceipt[] {
    const queue: Set<IPhysicalSupportReceiptIndexSupportReceipt> | undefined = recent.get(
      body,
    );
    if (queue === undefined || queue.size === 0) return [];
    const entries: IPhysicalSupportReceiptIndexSupportReceipt[] = [];
    let ordered: boolean = true;
    let previous: number = -1;
    for (const entry of queue) {
      const samples: IAutoMovieContactReceipt.ISample[] | undefined =
        entry.receipt.samples;
      const tail: IAutoMovieContactReceipt.ISample | undefined = samples?.at(
        -1,
      );
      if (tail === undefined || (tail.start <= time && time > tail.end + dt)) {
        queue.delete(entry);
        continue;
      }
      // A future tail may coexist with a preceding eligible sample. The
      // collector owns the latest-at-time choice and reads the same receipt.
      if (samples![0]!.start > time) continue;
      ordered &&= previous < entry.ordinal;
      previous = entry.ordinal;
      entries.push(entry);
    }
    if (!ordered) entries.sort((a, b): number => a.ordinal - b.ordinal);
    return entries.map(({ receipt }): IAutoMovieContactReceipt => receipt);
  }

  for (const [ordinal, receipt] of prefix.entries())
    note(receipt, ordinal, through);
  return { note, read };
}
