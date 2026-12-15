import type { IHumanGraspPlacement } from "../../grasp/IHumanGraspPlacement";
import type { ICandidate } from "./ICandidate";

/**
 * Stream the stable grasp-floor order of material wrist goals.
 *
 * A placement's preference bounds its floor until the arm is fitted. Refine only
 * the current minimum and put it back under its exact floor, breaking ties
 * by the original position at both stages (Hjaltason and Samet, 1999).
 */
export function* rankFixedGrasps(
  choices: readonly IHumanGraspPlacement[],
  fit: (placement: IHumanGraspPlacement) => ICandidate | undefined,
  cutoff: () => number | undefined,
): Generator<ICandidate> {
  const costs: number[] = choices.map(
    (choice: IHumanGraspPlacement): number => choice.preference,
  );
  const fitted: (ICandidate | undefined)[] = new Array(choices.length);
  // The least item is last. Each placement moves at most once.
  const order: number[] = choices
    .map((_: IHumanGraspPlacement, index: number): number => index)
    .sort((a: number, b: number): number => costs[b]! - costs[a]! || b - a);
  while (order.length > 0) {
    const index: number = order.pop()!;
    const limit: number | undefined = cutoff();
    if (limit !== undefined && costs[index]! >= limit) return;
    const exact: ICandidate | undefined = fitted[index];
    if (exact !== undefined) {
      yield exact;
      continue;
    }
    const value: ICandidate | undefined = fit(choices[index]!);
    if (value === undefined) continue;
    costs[index] = value.floor;
    if (limit !== undefined && value.floor >= limit) continue;
    let low: number = 0;
    let high: number = order.length;
    while (low < high) {
      const middle: number = (low + high) >>> 1;
      const other: number = order[middle]!;
      const cost: number = costs[other]!;
      if (cost > value.floor || (cost === value.floor && other > index))
        low = middle + 1;
      else high = middle;
    }
    if (low === order.length) yield value;
    else {
      fitted[index] = value;
      order.splice(low, 0, index);
    }
  }
}
