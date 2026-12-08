import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionHumanRelease,
} from "@automovie/interface";

import { pushPull as pushPullPushPull } from "../internal/push-pull/pushPull";
import { release as throwingRelease } from "../internal/throwing/release";

/**
 * A hand's acts on the prop it holds that move the prop rather than the body.
 */
export namespace AutoMovieMotionHumanPropActs {
  /**
   * Letting go: a hand opens on what it holds, and the held prop leaves it
   * (`IAutoMovieMotionHumanRelease.IParams`).
   *
   * The hand stays as the posture beneath carries it, the hold keeping the
   * prop in it, and opens at `open`, the decisive instant, a brief pause after
   * the entry. At `open` the prop is launched with the hand's own velocity
   * there (`AutoMovieMotionHumanCustody.launch`), so a drop from a still hand
   * falls and one from a moving carrier carries its speed. A prop that rests
   * on something the hand held back (an arrow on a drawn string) is loosed
   * along its line instead (`AutoMovieMotionHumanCustody.loose`), at the
   * launcher's speed plus the hand's velocity.
   *
   * It is performed over a carrier and claims only that hand.
   *
   * Events: `hold` and `open`.
   *
   * @param context The occurrence, with the hand, prop or launch bound.
   * @returns The prepared release.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `hand` when the hand
   *   holds nothing and no prop is loosed.
   * @mechanics delegated
   */
  export function release(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelease.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return throwingRelease(context);
  }

  /**
   * A heavy load moved by its two handles without being carried: pushed ahead
   * walking forward, or pulled walking backward
   * (`IAutoMovieMotionHumanPushPull.IParams`).
   *
   * The hands close on the handles where the load stands and carry it with the
   * chest along one level leg to `to`, the load keeping its entry offset. The
   * declared level is the resistance Lett and McGill (2006) measured it as
   * (`light` 45.5 N, `moderate` 222.5 N, `heavy` 400.5 N), which
   * `AutoMovieMotionHumanCustody.measurePush` balances into the trunk's lean
   * and the walk's pace. A pull keeps the entry heading, facing the load.
   *
   * Events: `roll` as the walk starts and `release` as the hands let go at the
   * stop. Cuts to standing or walking open at `release`.
   *
   * @param context The standing entry, the load, its handles and the
   *   destination.
   * @returns The prepared haul.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `way` for a drag and
   *   on `moves` for a press in place, which wait on their commands (#4896),
   *   and on `to` when absent; `base` on a nonstanding or unplanted entry;
   *   `affordance` or `reach` as the handle grips refuse.
   * @mechanics local the load level's resistance and the walk under the haul
   *   (`pushPull`)
   */
  export function pushPull(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPushPull.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return pushPullPushPull(context);
  }
}
