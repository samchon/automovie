import type { IAutoMovieMotionLegged } from "@automovie/interface";

import type { LeggedCarriage } from "../../nonhuman-locomotion/LeggedCarriage";

/** Private readers of one immutable footfall generation. */
export interface ILeggedTransport<Gait extends string, Effector extends string> {
  /** Read the timing result with the plan operation's diagnostic address. */
  footfalls(): IAutoMovieMotionLegged.IPlanResult<Gait, Effector>;

  /**
   * Bind one support generation, with the movement's own diagnostic address.
   * Each accepted reader keeps its original rig and terrain.
   */
  move<Link extends string>(
    support: Pick<
      IAutoMovieMotionLegged.IMove<Gait, Effector, Link, string>,
      "entity" | "neck" | "ground" | "lean" | "tail"
    >,
    receive?: (carriage: LeggedCarriage<Link>) => void,
  ): IAutoMovieMotionLegged.IMoveResult<Gait, Effector, Link>;
}
