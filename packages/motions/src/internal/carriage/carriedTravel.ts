import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartClaim,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { ICarriage } from "./ICarriage";
import { carriedAttitude } from "./carriedAttitude";

/**
 * Travel on the feet in a carriage, with something held or watched on the same clock.
 *
 * The carriage is reached at `carried` and left at `carriedEnd`, and the clock lasts as
 * long as the travel.
 */
export function carriedTravel(
  props: carriedTravel.IProps,
): IAutoMovieMotionHumanPlay {
  const { name, travel, policy, carriage, manner, claims = [], more = [] } = props;
  const { clock, operations } = carriedAttitude(
    { type: "operation", operation: { type: "input", name: "route" } },
    carriage,
  );
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: travel.type, name: "route" },
      parts: [
        ...claims,
        { type: "inputs", name: "carriage", over: ["base"], chained: true },
      ],
      policy,
    },
    binding: {
      timing: { ...clock, ...(manner === undefined ? {} : { manner }) },
      operands: { route: travel },
      groups: { carriage: [...operations, ...more] },
    },
  };
}

/** Companion types of {@link carriedTravel}. */
export namespace carriedTravel {
  export interface IProps {
    /** The name of the play. */
    readonly name: string;

    /** What moves the feet, which decides how long all of it lasts. */
    readonly travel: IAutoMovieMotionHumanOperand<string>;

    /** What may cut in, and what the play is about. */
    readonly policy: IAutoMovieMotionHumanPlay["law"]["policy"];

    /** How the traveller carries themself. */
    readonly carriage: ICarriage;

    /** How the clock runs, for a travel that does not take the manner itself. */
    readonly manner?: IAutoMovieMotionManner;

    /** The sites of a load that the hands keep; none when absent. */
    readonly claims?: readonly IAutoMovieMotionHumanPartClaim[];

    /** What else is done, on the instants of the carriage; nothing when absent. */
    readonly more?: readonly IAutoMovieMotionHumanOperand<string>[];
  }
}
