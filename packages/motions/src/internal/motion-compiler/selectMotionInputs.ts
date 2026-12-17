import type { IAutoMovieMotionDefinition } from "@automovie/interface";

import type { IMotionCallDemand } from "./IMotionCallDemand";
import type { IMotionSelection } from "./IMotionSelection";
import type { IMotionSignature } from "./IMotionSignature";

/**
 * Close a selected order over scalar and movement arguments. All edges point to
 * earlier declarations, so one backwards pass accounts for forwarded reads
 * even through a chain of calls. Branches, counts and cut projections retain
 * their own runtime guards. A port activated solely for its effects exposes
 * only the reads required by those effects.
 */
export function selectMotionInputs(
  definition: IAutoMovieMotionDefinition,
  signatures: readonly IMotionSignature[],
  calls: ReadonlyMap<number, IMotionCallDemand> | undefined,
  order: readonly number[],
  outputs: readonly number[],
): IMotionSelection {
  let reads: Set<string> | undefined;
  let forwarded: Set<number> | undefined;
  function requireGuardedPort(slot: number): void {
    const command: (typeof definition.commands)[number] = definition.commands[slot]!;
    if (command.type === "choice" || command.type === "repeat")
      (forwarded ??= new Set()).add(slot);
  }
  if (calls === undefined || order.length === 0) {
    for (const slot of order) {
      const command: (typeof definition.commands)[number] = definition.commands[slot]!;
      if (command.type === "read" || command.type === "receive")
        (reads ??= new Set()).add(command.input);
      for (const [operand] of signatures[slot]!.operands)
        requireGuardedPort(operand);
    }
    return { order, reads, forwarded };
  }
  const reached: Set<number> = new Set(order);
  const consumed: Set<number> = new Set(outputs);
  for (let slot: number = order[order.length - 1]!; slot >= 0; --slot) {
    if (!reached.has(slot)) continue;
    const command: (typeof definition.commands)[number] = definition.commands[slot]!;
    if (command.type === "read" || command.type === "receive")
      (reads ??= new Set()).add(command.input);
    for (const [operand] of signatures[slot]!.operands) {
      requireGuardedPort(operand);
      consumed.add(operand);
      reached.add(operand);
    }
    const call: IMotionCallDemand | undefined = calls.get(slot);
    if (call === undefined) continue;
    for (const pair of consumed.has(slot) ? call.output : call.effects)
      if (pair.type === "input") (reads ??= new Set()).add(pair.source);
      else if (pair.type === "slot") {
        reached.add(pair.slot);
        consumed.add(pair.slot);
        requireGuardedPort(pair.slot);
        if (definition.commands[pair.slot]!.type === "call")
          (forwarded ??= new Set()).add(pair.slot);
      }
  }
  return {
    order: reached.size === order.length
      ? order
      : [...reached].sort((a: number, b: number): number => a - b),
    reads,
    forwarded,
  };
}
