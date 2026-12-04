import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanHoldSeat } from "./IHumanHoldSeat";
import { prepareMoveHumanHold } from "../human-contact-windows/prepareMoveHumanHold";
import { solveHumanHoldArrival } from "../human-contact-windows/solveHumanHoldArrival";
import { solveHumanHoldSeat } from "../../perform/internal/solveHumanHoldSeat";

/*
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
