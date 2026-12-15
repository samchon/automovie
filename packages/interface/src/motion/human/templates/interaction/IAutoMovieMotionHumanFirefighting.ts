import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanFirefight } from "./IAutoMovieMotionHumanFirefight";

/** The parameter types of the Firefighting methods. */
export namespace IAutoMovieMotionHumanFirefighting {
  /**
   * The parameters of `pass`: those of `extinguish` and the hand that carries
   * the extinguisher.
   */
  export interface IPass extends IAutoMovieMotionHumanFirefight.IExtinguish {
    /** The hand that carries the extinguisher; `right` when absent. */
    hand?: AutoMovieHumanSide;
  }

  /**
   * The team's shared parameters: the line, the advance, the target and the
   * sweeps; each member's role and grip are set per member.
   */
  export type IHoseTeam = Omit<
    IAutoMovieMotionHumanFirefight.IHoseLine,
    "role" | "grip"
  >;
}
