import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The trunk's closed forms that bring a target within an arm's reach, shared
 * by the reach's recourse (`AutoMovieMotionHumanReach`'s lower rung) and by
 * every law that sinks the body for a hold.
 */
export namespace HumanTrunkReach {
  /*
   * A target's place against the shoulder the trunk carries, world metres.
   */
  export interface IGap {
    /* The shoulder joint. */
    shoulder: IAutoMovieVector3;

    /* The point the arm reaches. */
    target: IAutoMovieVector3;

    /* The shoulder-to-target distance the arm may use, metres. */
    reach: number;
  }

  /*
   * The least drop of an upright crouch (the hips sinking straight down, the
   * trunk upright) that brings a target below the shoulder within reach: the
   * shoulder sinks with the hips, so the drop `d` solves `h^2 + (v_y + d)^2 =
   * R^2` for the target's horizontal offset `h` and height `v_y` from the
   * shoulder, its least root. None where the target is already within reach,
   * or where its horizontal offset alone is beyond reach, which no lowering
   * closes.
   * Parameter gap: The shoulder, the target and the reach.
   * Returns: Metres, or null.
   */
  export function lower(gap: IGap): number | null {
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      gap.target,
      gap.shoulder,
    );
    const across: number = v.x * v.x + v.z * v.z;
    if (across >= gap.reach * gap.reach) return null;
    const drop: number = -v.y - Math.sqrt(gap.reach * gap.reach - across);
    return drop > 0 ? drop : null;
  }
}
