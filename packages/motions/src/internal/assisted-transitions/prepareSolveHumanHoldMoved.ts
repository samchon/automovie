import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareMoveHumanHold } from "../human-contact-windows/prepareMoveHumanHold";
import { solveHumanHoldArrival } from "../human-contact-windows/solveHumanHoldArrival";
import type { IHumanHoldSeat } from "./IHumanHoldSeat";
import { solveHumanHoldSeat } from "./solveHumanHoldSeat";

/**
 * A span's offset at a film second, solved from the actions placed so far: the
 * seat it keeps (`solveHumanHoldSeat`), moved to the socket its hand sets the
 * prop on (`solveHumanHoldArrival`).
 */
export function prepareSolveHumanHoldMoved(
  input: IHumanHoldSeat,
): (t: number, hand: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  return prepareMoveHumanHold(
    input.grip,
    solveHumanHoldSeat(input),
    solveHumanHoldArrival(input),
  );
}
