import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/** The trunk keeps balance from the lowest pose until the crouch ascends. */
export const CROUCH_BALANCE: IAutoMovieMotionHumanBalance = {
  by: "trunk",
  from: { event: "lowest" },
  to: { event: "ascend" },
};
