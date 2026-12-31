import { followTies } from "../joint-keeping/followTies";
import { holdLocks } from "../joint-keeping/holdLocks";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { prepareSolvePlan } from "../solve-order/prepareSolvePlan";
import { prepareCostComparison } from "./prepareCostComparison";
import { solidsAt } from "./solidsAt";
import type { solveSecond } from "./solveSecond";

/**
 * Read once what every solve on one movement asks of it, whatever its second is.
 *
 * It holds only for these pieces. Who moves one of them has to prepare again.
 *
 * @param until The last second that is solved. One behind it is answered as well, but not from here.
 */
export function prepareMovement(
  timed: ITimed,
  { pieces, locks }: Pick<IMovement, "pieces" | "locks">,
  until: number,
): Required<Pick<Parameters<typeof solveSecond>[1], "plan" | "locks" | "solids" | "ties">> & {
  readonly sameCosts?: ReturnType<typeof prepareCostComparison>;
} {
  return {
    plan: prepareSolvePlan((asked) => timed.passes.orderSolve(asked), timed.passes.weighRig),
    sameCosts: prepareCostComparison(timed),
    locks: locks ?? holdLocks(timed, pieces),
    solids: solidsAt(timed, pieces, []),
    ties: followTies(timed, pieces, until),
  };
}
