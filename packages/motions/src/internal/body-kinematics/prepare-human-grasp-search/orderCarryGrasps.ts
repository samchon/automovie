import type { IHumanGraspPlacement } from "../../grasp/IHumanGraspPlacement";
import type { IStages } from "./IStages";

/**
 * Visit candidates by reach tier, then angular distance and authored order.
 *
 * A front candidate can be tried immediately. Each later tier is already
 * ordered when the preceding one is exhausted. No comparator reads a wrist.
 */
export function* orderCarryGrasps(
  choices: readonly IHumanGraspPlacement[],
  tier: IStages["carryTier"],
): Generator<IHumanGraspPlacement> {
  const ordered: IHumanGraspPlacement[] = [...choices].sort(
    (a: IHumanGraspPlacement, b: IHumanGraspPlacement): number =>
      Math.abs(a.turn) + Math.abs(a.tilt) - (Math.abs(b.turn) + Math.abs(b.tilt)),
  );
  if (tier === undefined) {
    yield* ordered;
    return;
  }
  const back: IHumanGraspPlacement[] = [];
  const outside: IHumanGraspPlacement[] = [];
  for (const choice of ordered) {
    const priority: number = tier(choice);
    if (priority === 0) yield choice;
    else if (priority === 1) back.push(choice);
    else outside.push(choice);
  }
  yield* back;
  yield* outside;
}
