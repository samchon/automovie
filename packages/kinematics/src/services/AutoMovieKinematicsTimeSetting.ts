import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import type { ILeg } from "../internal/leg-solving/ILeg";
import type { ILegRead } from "../internal/leg-solving/ILegRead";
import type { IPassState } from "../internal/leg-solving/IPassState";
import type { IPasses } from "../internal/leg-solving/IPasses";
import type { ITimed } from "../internal/leg-solving/ITimed";
import type * as iAskedDuration from "../internal/schedule-setting/IAskedDuration";
import { openMoments } from "../internal/schedule-setting/openMoments";
import { setTimes } from "../internal/schedule-setting/setTimes";
import { settleMoments } from "../internal/schedule-setting/settleMoments";
import type { IWay } from "../internal/way-playing/IWay";
import type { AutoMovieKinematicsMomentTimes } from "./AutoMovieKinematicsMomentTimes";

/** Set the seconds of the moments of a leg. */
export namespace AutoMovieKinematicsTimeSetting {
  /** A bound between two moments that was found while the movement was worked out. */
  export type IAskedDuration = iAskedDuration.IAskedDuration;

  /**
   * Give every moment its second, and every way its time.
   *
   * It is asked again when a round has found that some movement needs longer. The declared
   * durations stand first in the list, so their numbers are the same in every round.
   *
   * Stated seconds count before the limits of the rigs, and these before what the rounds have
   * found. The solve itself tells which bounds gave way, so nothing is tried one by one. A
   * movement that is given less time than its limits need is played in the time that it has, and
   * only such a one loses its limits.
   *
   * A stated speed at the end of a way gives way before a stated second does. Only a way whose
   * latest end contradicts the rest loses it, and every other one keeps its speed.
   *
   * Stated times that contradict each other by themselves have seconds all the same, with a finding
   * for each contradiction. What a round has found and a stated second forbids is not told here,
   * because the check of the finished curves names the limit that is passed.
   *
   * How fast a way banks, and how fast a rate changes, is known only at some seconds. So these are
   * set a second time where one of both needs longer.
   *
   * A pass that lasts as long as a frame needs for a way is known only when the paths and the bases are laid.
   * So the times are set a second time with what these tell.
   *
   * A contact with something that moves gets the earliest second that its bounds allow. Who goes there
   * waits for its target until a round has found where both meet.
   *
   * A path that cannot be played at its seconds is told and left out, and the times are set once more
   * without it, because it asks for none any more.
   *
   * An event and a choice that no leg has decided never come. What waits for one does not happen, and
   * the answer holds the staging as it is played without it. What has passed keeps its second to the
   * last bit. Where something that is in force is called off later, the seconds are those that hold as
   * if it were not, because the movement up to there knows nothing of it.
   *
   * @param props.state What earlier rounds have found.
   * @param props.leg What is decided when the leg begins. Absent, nothing ever is, and everything is
   *   planned at once with whatever calls it off.
   */
  export function set(props: ILegRead & {
    readonly passes: IPasses;
    readonly ways: readonly IWay[];
    readonly state: Pick<IPassState, "durations" | "limits" | "wanted">;
    readonly leg?: ILeg;
    readonly ridingSupports?: readonly IAutoMovieStagingRidingSupport[];
  }): IAutoMovieStagingResult<ITimed> {
    return setTimes(props);
  }

  /**
   * The moments of a staging, with those that are not decided yet and those that call something off.
   *
   * No event and no choice is judged yet, so their moments never come.
   */
  export function open(
    staging: IAutoMovieResolvedStaging,
  ): Pick<AutoMovieKinematicsMomentTimes.IProps, "moments" | "events" | "cuts" | "readers"> {
    return openMoments(staging);
  }

  /**
   * A staging as it is played once its moments have their seconds.
   *
   * What begins at a moment that never comes does not happen, and a body that would begin there
   * is never there. What waits for such a moment to end lasts to the end of the staging. So no
   * later part meets a moment without a second.
   *
   * @param seconds The second of each moment, `Infinity` for one that never comes.
   */
  export function settle(
    staging: IAutoMovieResolvedStaging,
    seconds: Float64Array,
  ): IAutoMovieResolvedStaging {
    return settleMoments(staging, seconds);
  }
}
