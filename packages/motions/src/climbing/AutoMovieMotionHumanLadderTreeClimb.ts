import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Action templates for ladder and tree climbing. */
export namespace AutoMovieMotionHumanLadderTreeClimb {
  /** A staged descent from an existing branch hang to level ground. */
  export interface IBranchDrop {
    /** Seconds to keep the entry grips before release. Zero releases on entry. */
    holdSeconds: number;

    /** Positive seconds from release through the landing hold. */
    dropSeconds: number;

    /** World Y of the body root when standing on the Y = 0 floor, in metres. */
    landingRootHeight: number;
  }

  /**
   * Release a branch hang and descend to the floor on a vertical wire route.
   *
   * Enter hanging from the branch with both feet unplanted. The entry grips
   * end at `release`, the decisive cue. The root descends on the minimum-jerk
   * clock of {@link AutoMovieMotionHumanBase.fly}. Both feet plant at
   * `land` and hold through `arrive`. The ending base is standing.
   * Skill, seed and tempo preserve both authored phase durations.
   *
   * @param context The displayed hang and the authored drop and landing.
   * @returns The prepared drop with entry grip and landing plant windows.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` for an entry other
   *   than hanging. `parameter` on `holdSeconds` or `dropSeconds` outside
   *   their ranges, on `entry.root.y` at or below the landing root height,
   *   or on `land` when the landing root is off standing height.
   * @see https://github.com/samchon/automovie/issues/4440
   * @see https://doi.org/10.1523/JNEUROSCI.05-07-01688.1985
   */
  export function dropFromBranch(
    context: IAutoMovieMotionHumanActionContext<IBranchDrop>,
  ): IAutoMovieMotionHumanPrepared {
    AutoMovieMotionHumanEntry.base(context, ["hanging"]);
    const { holdSeconds, dropSeconds, landingRootHeight }: IBranchDrop =
      context.params;
    AutoMovieMotionHumanRefusal.Bound.least("holdSeconds", holdSeconds, 0, "s");
    AutoMovieMotionHumanRefusal.Bound.above("dropSeconds", dropSeconds, 0, "s");
    const root: IAutoMovieVector3 =
      context.entry.pose.root?.translation ?? context.entry.posture.root;
    AutoMovieMotionHumanRefusal.Bound.above(
      "entry.root.y",
      root.y,
      landingRootHeight,
      "m",
    );
    const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "drop" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "hold", length: holdSeconds, fixed: true, event: false },
          { name: "drop", length: dropSeconds, fixed: true, event: false },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.fly(context, {
        phases,
        route: [root, { ...root, y: landingRootHeight }],
        start: "drop",
        end: "end",
        land: true,
      }),
      parts: [],
      decisive: "release",
    });
  }

  /** A fixed ladder route between the floor and an upper landing. */
  export interface ILadderAccess {
    /** The fixed ladder with numbered rungs and a bar on each side. */
    ladder: string;

    /** Whole rungs below the landing, positive for ascent and negative for descent. */
    rungs: number;

    /** The fixed upper surface, whose direction agrees with the rung count. */
    landing: IAutoMovieMotionHumanClimbLadder.ILanding;

    /** Authored seconds, at least the duration returned by `Base.measureClimb`. */
    seconds: number;
  }

  /**
   * Climb between the floor and a named landing using both hands.
   *
   * Enter standing and facing the ladder from its departure surface. The
   * hands take the rungs and the two rails supporting the top transfer. The
   * feet change supports one at a time. The route emits its stance cues and
   * `move<n>` contact arrivals, ending on two feet with both hands free.
   * The authored seconds are fixed across tempo changes.
   *
   * @param context The standing entry, fixed ladder and landing, and climb clock.
   * @returns The prepared access with its grip and foot contact windows.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for an invalid rung count,
   *   direction or phase length, `affordance` for an incompatible ladder,
   *   landing or entry, or `reach` for an unreachable stance.
   * @see https://github.com/samchon/automovie/issues/4492
   */
  export function climbLadderAccess(
    context: IAutoMovieMotionHumanActionContext<ILadderAccess>,
  ): IAutoMovieMotionHumanPrepared {
    const { ladder, rungs, landing, seconds }: ILadderAccess = context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "climb" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "climb", length: seconds, fixed: true, event: false }],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.climb(context, {
        phases,
        route: { type: "ladder", ladder, rungs, landing },
        start: "start",
        end: "end",
      }),
      parts: [],
    });
  }
}
