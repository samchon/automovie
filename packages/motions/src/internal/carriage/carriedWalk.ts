import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import type { ICarriage } from "./ICarriage";
import { carriedTravel } from "./carriedTravel";

/**
 * Walk to a place in a carriage, with something held or watched on the same clock.
 *
 * The carriage is reached at `carried` and left at `carriedEnd`, and the clock lasts as
 * long as the walk.
 */
export function carriedWalk(
  props: carriedWalk.IProps,
): IAutoMovieMotionHumanPlay {
  const { name, route, carriage, more = [] } = props;
  return carriedTravel({
    name,
    travel: AutoMovieMotionHumanStep.prepareWalk(route).operation,
    policy: {
      family: "walk",
      // Any action may take over at any instant, and the carriage then goes in the seconds of its release.
      interrupts: { any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0, blend: carriage.release }] },
    },
    carriage,
    more,
  });
}

/** Companion types of {@link carriedWalk}. */
export namespace carriedWalk {
  /** A walk and the gait it is done in. */
  export type IRoute = IAutoMovieMotionHumanWalkParams & Pick<IAutoMovieMotionHumanBase.IRoute, "gait" | "within">;

  export interface IProps {
    /** The name of the play. */
    readonly name: string;

    /** Where the walk goes. */
    readonly route: IRoute;

    /** How the walker carries themself. */
    readonly carriage: ICarriage;

    /** What else is done, on the instants of the carriage; nothing when absent. */
    readonly more?: readonly IAutoMovieMotionHumanOperand<string>[];
  }
}
