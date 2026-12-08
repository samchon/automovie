import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { stretch as stretchingStretch } from "../internal/stretching/stretch";

/** Standing static stretches held and released (`IAutoMovieMotionHumanStretch`). */
export namespace AutoMovieMotionHumanStretching {
  /**
   * Enter a standing static stretch, hold it at the depth's share of the joint
   * range and release it.
   *
   * The phrase enters over 1.5 s (the defaults key `stretch.enter`), holds
   * `hold` seconds (`stretch.hold`, 30 s, Bandy, Irion and Briggler 1997) and
   * releases over 1.5 s; the manner scales the moving phases by its tempo and
   * the hold by its hold factor. `mild` uses half of each joint's range and
   * `moderate` 0.9 of it (`stretch.mild`, `stretch.moderate`), read on the
   * performer's own ranges. `side` names the stretched side, so a side bend
   * leans away from it.
   *
   * - `neckSide`: the head rolls toward the other shoulder, the neck and the
   *   head each within its own lateral range.
   * - `overheadSide`: both arms rise overhead by their own joint angles
   *   (`stretch.overheadShoulder`, `stretch.overheadElbow`), the palms facing
   *   in, while the spine bends toward the other side over planted feet, the
   *   arms riding the chest.
   *
   * Events: `enter`, `reachEnd` and `release`. A cut to any action blends
   * smoothly at any second.
   *
   * @param context The standing entry and the stretch.
   * @returns The prepared stretch.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `kind` for
   *   `crossBody`, `quadriceps` and `tree`, which wait on their own-body
   *   contact laws (#4892), and on `hold` when negative; `base` on a
   *   nonstanding entry.
   * @mechanics local the depth's share of each joint's lateral range
   *   (`stretch`)
   */
  export function stretch(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return stretchingStretch(context);
  }
}
