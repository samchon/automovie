import type { IAutoMovieDirections, IAutoMovieStagingCoursePoints, IAutoMovieStagingGroup } from "@automovie/interface";

import { walkHelpers } from "../../../internal/locomotion/walkHelpers";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { walkSteps } from "../../../internal/test/walkSteps";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";

/** Even steps of a person of a case for an act that takes them, in metres of the scene and with the left foot first. */
export function gaitOf({ begins, stops, ...way }: gaitOf.IGait): ReturnType<typeof AutoMovieMotionWalk.evenSteps> {
  return AutoMovieMotionWalk.evenSteps({ ...evenOf(way), begins, stops, stood: STAGE_START });
}
export namespace gaitOf {
  /** How somebody goes. */
  export interface IWay extends Pick<AutoMovieMotionWalk.IEven, "seconds"> {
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

  /** The same with the moments of the act that takes the steps. */
  export interface IGait extends IWay, Pick<AutoMovieMotionWalk.IEvenSteps, "begins" | "stops"> {}

  /** The same steps as an act of their own. */
  export function walks({ id, location, from, ...way }: IWay & Omit<IAutoMovieMotionStart, "until">): IAutoMovieStagingGroup {
    return AutoMovieMotionWalk.evenly({ ...evenOf(way), id, location, from, stood: STAGE_START });
  }

  /** The way of what is pushed, pulled or carried with these steps, by the clock of the feet as the hips are. */
  export function goes({ person = "a", begins, stops, step, steps, way = 1 }: Omit<IGait, "seconds" | "lifts">): readonly IAutoMovieStagingCoursePoints.IPoint[] {
    return walkHelpers.goes({ body: person, by: "scene", step: way * step, passes: steps / 2, begins, stops, shared: SHARED, loads: walkSteps.LOAD });
  }

  /** Seconds that the steps take, with the time in which the weight goes over the foot that stays. */
  export function lasts({ steps, seconds }: Pick<IGait, "steps" | "seconds">): number {
    return walkSteps.LOAD +(steps + 1) * seconds;
  }

  /** What a sole that stands on a step keeps of its place. */
  export const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(15), turnZ: bounded(10) };
}

function evenOf({ person = "a", step, seconds, steps, way = 1, lifts = 0.05 }: gaitOf.IWay): AutoMovieMotionWalk.IEven {
  return {
    step: way * step,
    seconds,
    passes: steps / 2,
    body: person,
    by: "scene",
    first: "left",
    shared: SHARED,
    loads: walkSteps.LOAD,
    lowers: -0.035,
    on: way < 0 ? AutoMovieMotionWalk.BACK : AutoMovieMotionWalk.ROLLS,
    hold: gaitOf.LEVEL,
    lifts,
  };
}

/** Share of a step for which both feet bear. */
const SHARED: number = 0.2;
