import type { IHumanGraspPlacement } from "../../grasp/IHumanGraspPlacement";
import type { ICandidate } from "./ICandidate";

/**
 * Stream the stable grasp-floor order of material wrist goals.
 *
 * A placement's preference bounds its floor until the arm is fitted. Refine
 * only the current minimum and raise its key to the exact floor, breaking
 * ties by the original position at both stages (Hjaltason and Samet, 1999).
 * Floyd's bottom-up heap (Algorithm 245, 1964) needs only downward repairs
 * here. Each placement raises the root at most once and leaves once.
 */
export function* rankFixedGrasps(
  choices: readonly IHumanGraspPlacement[],
  fit: (placement: IHumanGraspPlacement) => ICandidate | undefined,
  cutoff: () => number | undefined,
  lower?: ReadonlyMap<IHumanGraspPlacement, number>,
): Generator<ICandidate> {
  const costs: number[] = choices.map(
    (choice: IHumanGraspPlacement): number => choice.preference + (lower?.get(choice) ?? 0),
  );
  const fitted: (ICandidate | undefined)[] = new Array(choices.length);
  const order: number[] = choices.map(
    (_: IHumanGraspPlacement, index: number): number => index,
  );
  function before(left: number, right: number): boolean {
    return costs[left]! < costs[right]! ||
      (costs[left] === costs[right] && left < right);
  }
  function sink(parent: number): void {
    const index: number = order[parent]!;
    for (;;) {
      let child: number = 2 * parent + 1;
      if (child >= order.length) break;
      if (child + 1 < order.length && before(order[child + 1]!, order[child]!))
        ++child;
      if (!before(order[child]!, index)) break;
      order[parent] = order[child]!;
      parent = child;
    }
    order[parent] = index;
  }
  for (
    let parent: number = Math.floor(order.length / 2) -
    1;
    parent >= 0;
    --parent
  )
    sink(parent);
  while (order.length > 0) {
    const index: number = order[0]!;
    const limit: number | undefined = cutoff();
    if (limit !== undefined && costs[index]! >= limit) return;
    const exact: ICandidate | undefined = fitted[index];
    if (exact !== undefined) yield exact;
    else {
      const value: ICandidate | undefined = fit(choices[index]!);
      if (value !== undefined && (limit === undefined || value.floor < limit)) {
        costs[index] = value.floor;
        fitted[index] = value;
        sink(0);
        continue;
      }
    }
    const last: number = order.pop()!;
    if (order.length > 0) {
      order[0] = last;
      sink(0);
    }
  }
}
