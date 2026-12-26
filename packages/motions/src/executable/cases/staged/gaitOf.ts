import type { IAutoMovieDirections } from "@automovie/interface";

import { walkHelpers } from "../../../internal/locomotion/walkHelpers";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";

/** `walkHelpers.cycle` for a person of a case, in metres of the scene and with the left foot first. */
export function gaitOf({ person = "a", begins, stops, step, seconds, steps, way = 1, lifts = 0.05 }: gaitOf.IGait): ReturnType<typeof walkHelpers.cycle> {
  return walkHelpers.cycle({
    begins,
    stops,
    step: way * step,
    seconds,
    count: steps,
    body: person,
    stood: STAGE_START,
    by: "scene",
    first: "left",
    shared: 0.2,
    on: way < 0 ? AutoMovieMotionWalk.BACK : AutoMovieMotionWalk.ROLLS,
    hold: gaitOf.LEVEL,
    lifts,
  });
}
export namespace gaitOf {
  /** How somebody goes. */
  export interface IGait extends Pick<walkHelpers.ICycle, "seconds" | "begins" | "stops"> {
    /** The person `a` when absent. */
    readonly person?: string;

    /** Metres from the place of one foot to that of the other. */
    readonly step: number;

    /** -1 for a way back. Ahead when absent. */
    readonly way?: 1 | -1;

    /**
     * Number of steps.
     *
     * @minimum 2
     * @multipleOf 2
     */
    readonly steps: number;

    /** Metres by which a foot goes straight up before it swings and comes straight down. 0.05 when absent. */
    readonly lifts?: number;
  }

  /** Seconds that the steps take. */
  export function lasts({ steps, seconds }: Pick<IGait, "steps" | "seconds">): number {
    return (steps + 1) * seconds;
  }

  /** What a sole that stands on a step keeps of its place. */
  export const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(15), turnZ: bounded(10) };
}
