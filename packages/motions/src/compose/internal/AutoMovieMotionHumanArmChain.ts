import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { HumanLimbVanishedRefusal } from "../../posture/internal/HumanLimbVanishedRefusal";
import { blendHumanJoint } from "../../posture/internal/blendHumanJoint";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanArmAngles } from "./AutoMovieMotionHumanArmAngles";
import { AutoMovieMotionHumanArmCourse } from "./AutoMovieMotionHumanArmCourse";
import { AutoMovieMotionHumanArmPlayed } from "./AutoMovieMotionHumanArmPlayed";
import { courseHumanElbowPath } from "./courseHumanElbowPath";

/*
 * A law's arm goals fitted along the action's course, each instant's fit
 * continuing the swivel and the branch the course chose before it.
 */
export namespace AutoMovieMotionHumanArmChain {
  /*
   * The posture at a second with its arm goals solved along the course and
   * written as joints.
   *
   * A goal fitted alone at each second takes the best of the arm's swivels for
   * that second, and where two swivels trade places the arm jumps between two
   * seconds a frame apart (a bending free arm's elbow moved 0.2 m between the
   * descent's shares 0.7475 and 0.7474). The course is therefore fitted on the
   * planner's frame grid from the action's start, each instant continuing the
   * swivel, the branch and the arms the instant before chose
   * (`IAutoMovieSwivelNear`), the per-frame coherence a game's IK keeps. A
   * continued fit holds its hand on the goal and moves the swivel at most one
   * articulation step from its seed (`hingedSwivelNear`), so the elbow follows
   * its hint smoothly and never across a ridge of the room. Where the arc of
   * swivels that takes the hand's turn vanishes on that path while another
   * path takes it, the arm's change of path over the stretch about the instant
   * is planned by the trajectory planner (`courseHumanElbowPath`) rather than
   * jumped between two instants. The course is plan
   * data: every instant is fitted once, in order, when the course is made, and
   * a second reads its arms off the two instants about it, blended joint by
   * joint (`blendHumanJoint`), with no fit of its own; so a second's arms do
   * not depend on the order the seconds are read in.
   * Parameter body: The body.
   * Parameter duration: The action's duration, seconds.
   * Parameter posture: The law's posture at a second, its arms as goals.
   * Parameter sides: The arms to fit along the course.
   * Parameter playback: Write the prepared arms and digits on a goal-free base
   * over the whole span when `angles`; otherwise write only active goals.
   * Parameter knots: Seconds whose goal must be met exactly, such as a key
   * press's deepest instant; each becomes an instant of the grid. None when
   * absent.
   * Returns: The posture at a second, those arms written as joints with their
   * goals removed; given the law's posture at that second already read, that
   * posture is the one written.
   */
  export function continued(
    body: IAutoMovieMotionHumanBody,
    duration: number,
    posture: (seconds: number) => IAutoMovieMotionHumanPosture,
    sides: readonly AutoMovieHumanSide[] = ["left", "right"],
    playback?: "angles",
    knots: readonly number[] = [],
  ): (
    seconds: number,
    now?: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture {
    const step: number = AutoMovieMotionHumanArmCourse.STEP;

    // The grid's instants: the frames from the start, the knots and the
    // action's end. A knot between two frames would otherwise be met only by
    // the blend of their joints, which cuts a sharp goal short, as trajopt
    // imposes a pose term at a timestep (`AutoMovieMotionHumanArmCourse.grid`).
    const times: number[] = [];
    for (let k: number = 0; k * step < duration - 1e-9; ++k)
      times.push(k * step);
    times.push(duration);
    for (const knot of knots)
      if (
        knot > 0 &&
        times.every((at: number): boolean => Math.abs(at - knot) > 1e-9)
      )
        times.push(knot);
    times.sort((a: number, b: number): number => a - b);
    while (times.at(-1)! > duration) times.pop();
    // The last instant at or before a second: 0 before the first.
    function lastAtOrBefore(t: number): number {
      let low: number = 0;
      let high: number = times.length - 1;
      while (high - low > 1) {
        const middle: number = (low + high) >> 1;
        if (times[middle]! <= t + 1e-9) low = middle;
        else high = middle;
      }
      return times[high]! <= t + 1e-9 ? high : low;
    }
    const course: IInstant[] = [];
    // One reader for the course's fits: the course is one operation on one body.
    const resolution: ReturnType<typeof prepareHumanPoseResolution> =
      prepareHumanPoseResolution();

    // An instant's goals fitted continuing the seeds given: the arms the fit
    // chose and their seeds; a fit that names no seed leaves the one it
    // continued. A released arm supplies its actual unforced endpoint
    // angles for the preceding interpolation without supplying an IK seed.
    function fit(
      at: IAutoMovieMotionHumanPosture,
      near: IAutoMovieMotionHumanResolveHumanPosture.INear,
    ): IInstant {
      const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolveHumanPosture.seeded(body, at, undefined, near, resolution);
      const arms: Partial<
        Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
      > = {};
      const next: Partial<
        Record<
          AutoMovieHumanLimb,
          NonNullable<
            IAutoMovieMotionHumanResolveHumanPosture.INear[AutoMovieHumanLimb]
          >
        >
      > = { ...near };
      for (const side of sides) {
        const limb: ContinuedFitLimb = `${side}Arm`;
        arms[side] = AutoMovieMotionHumanArmAngles.angles(solved.pose, side);
        if (at.limbs[limb] === undefined) continue;
        const seed: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"][typeof limb] =
          solved.seeds[limb];
        if (seed !== undefined && seed !== null)
          next[limb] = {
            ...seed,
            tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
          };
      }
      return { arms, near: next };
    }
    // An instant whose posture, goals included, is the one before it keeps
    // that instant's fit: the refinement a continued fit runs never returns
    // its seed exactly (the golden-section search's last probes, within the
    // swivel's resolution of the optimum: Kiefer 1953), so re-fitting an
    // unchanged goal stepped a held arm between two swivels a resolution
    // apart every frame (the overhead stretch's hold, 0.0004 degrees each
    // way). An IK seeded by the frame before solves nothing for a target
    // that has not moved, so a hold stays still.
    // Every instant is fitted here, in order from the start, so a second
    // read after is a closed-form blend of the two instants about it.
    // Where a continued arm's admitted arc vanishes while another elbow path
    // takes the hand's turn (`HumanLimbVanishedRefusal`), the arm's change of
    // path over the stretch between the knots about the instant is planned by
    // the trajectory planner (`courseHumanElbowPath`), and the stretch's
    // instants take the planned arm, the other arms fitted on it.
    const instants: ReadonlySet<number> = new Set<number>(knots);
    let previous: string | undefined;
    for (let j: number = 0; j < times.length; ++j) {
      const at: IAutoMovieMotionHumanPosture = posture(times[j]!);
      const key: string = JSON.stringify(at);
      try {
        course.push(
          j > 0 && key === previous
            ? course[j - 1]!
            : fit(at, j === 0 ? {} : course[j - 1]!.near),
        );
        previous = key;
      } catch (error: unknown) {
        if (j === 0 || !(error instanceof HumanLimbVanishedRefusal))
          throw error;
        j = planned(j, error.value as courseHumanElbowPath.Limb);
        previous = undefined;
      }
    }
    /*
     * Plan the vanishing arm's change of elbow path over the stretch about an
     * instant and lay the stretch's instants on it.
     * Returns: The stretch's last instant's index.
     */
    function planned(j: number, limb: courseHumanElbowPath.Limb): number {
      const side: AutoMovieHumanSide = courseHumanElbowPath.side(limb);
      const { from, to }: courseHumanElbowPath.IStretch =
        courseHumanElbowPath.stretch(
          times,
          j,
          instants,
          (k: number): boolean => posture(times[k]!).limbs[limb] !== undefined,
        );
      const entered: IAutoMovieSwivelNear | undefined =
        course[from]!.near[limb];
      const played: IAutoMovieMotionHumanArmTrajectory.Played =
        courseHumanElbowPath({
          body,
          limb,
          times: times.slice(from, to + 1),
          instants,
          posture: (seconds: number): IAutoMovieMotionHumanPosture =>
            posture(seconds),
          rest: course[from]!.arms[side]!,
          ...(entered === undefined ? {} : { hold: entered }),
        });
      course.length = from + 1;
      for (let k: number = from + 1; k <= to; ++k) {
        const goaled: IAutoMovieMotionHumanPosture = posture(times[k]!);
        const arm: IAutoMovieMotionHumanArmTrajectory.IPlayed = played(
          times[k]!,
        );
        const instant: IInstant = fit(
          AutoMovieMotionHumanArmPlayed.written(goaled, side, arm, arm.digits),
          course[k - 1]!.near,
        );
        const seed: IAutoMovieSwivelSeed | null = courseHumanElbowPath.seed(
          body,
          goaled,
          limb,
          arm,
        );
        course.push({
          arms: instant.arms,
          near: {
            ...instant.near,
            ...(seed === null
              ? {}
              : {
                  [limb]: {
                    ...seed,
                    tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
                  },
                }),
          },
        });
      }
      return to;
    }
    function instant(k: number): IInstant {
      return course[k]!;
    }
    const tracks =
      playback === undefined
        ? undefined
        : sides.map((side) => {
            function angles(k: number): IAutoMovieMotionHumanArmAngles.IAngles {
              return instant(k).arms[side]!;
            }
            return {
              side,
              fingers: AutoMovieMotionHumanArmPlayed.prepare(
                times,
                times.map((_, k) => angles(k).fingers ?? {}),
              ),
              intervals: times.map((_, k) =>
                blend(
                  body,
                  side,
                  angles(k),
                  angles(Math.min(k + 1, times.length - 1)),
                ),
              ),
            };
          });
    return (
      seconds: number,
      now?: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      const t: number = Math.min(duration, Math.max(0, seconds));
      const at: IAutoMovieMotionHumanPosture = now ?? posture(t);
      // The instants about the second: the instant at or before it and the
      // next, found by bisection since knots break the frames' even spacing.
      const k: number = Math.min(times.length - 2, lastAtOrBefore(t));
      const share: number =
        k < 0
          ? 0
          : Math.min(
              1,
              Math.max(0, (t - times[k]!) / (times[k + 1]! - times[k]!)),
            );
      if (tracks !== undefined) {
        let out: IAutoMovieMotionHumanPosture = at;
        for (const track of tracks)
          out = AutoMovieMotionHumanArmPlayed.written(
            out,
            track.side,
            track.intervals[Math.max(0, k)]!(share),
            track.fingers(t),
          );
        return out;
      }
      const before: IInstant = instant(Math.max(0, k));
      const after: IInstant = k < 0 ? before : instant(k + 1);
      const joints: IAutoMovieMotionHumanPosture["joints"] = { ...at.joints };
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...at.limbs };
      for (const side of sides) {
        const limb: ContinuedLimb = `${side}Arm`;
        if (at.limbs[limb] === undefined) continue;
        const from: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
          before.arms[side] ?? after.arms[side];
        const to: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
          after.arms[side] ?? before.arms[side];
        if (from === undefined || to === undefined) continue;
        const arm: IAutoMovieMotionHumanArmClearance.IArm = blend(
          body,
          side,
          from,
          to,
        )(share);
        joints[`${side}UpperArm`] = arm.upper;
        joints[`${side}LowerArm`] = arm.lower;
        joints[`${side}Hand`] = arm.hand;
        delete limbs[limb];
      }
      return { ...at, joints, limbs };
    };
  }

  /*
   * Prepare the three canonical joint blends of one arm interval.
   */
  function blend(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    from: IAutoMovieMotionHumanArmAngles.IAngles,
    to: IAutoMovieMotionHumanArmAngles.IAngles,
  ): (share: number) => IAutoMovieMotionHumanArmClearance.IArm {
    const upper = blendHumanJoint.between(
      body,
      `${side}UpperArm`,
      from.upper,
      to.upper,
    );
    const lower = blendHumanJoint.between(
      body,
      `${side}LowerArm`,
      from.lower,
      to.lower,
    );
    const hand = blendHumanJoint.between(
      body,
      `${side}Hand`,
      from.hand,
      to.hand,
    );
    return (share: number): IAutoMovieMotionHumanArmClearance.IArm => ({
      upper: upper(share),
      lower: lower(share),
      hand: hand(share),
    });
  }

  /*
   * A grid instant of the course: each goaled arm's fitted angles and the seeds
   * that continue them.
   */
  interface IInstant {
    arms: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
    >;
    near: IAutoMovieMotionHumanResolveHumanPosture.INear;
  }
}

/*
 * The alternatives of `ContinuedLimb`'s site.
 */
type ContinuedLimb = "leftArm" | "rightArm";

/*
 * The alternatives of `ContinuedFitLimb`'s site.
 */
type ContinuedFitLimb = "leftArm" | "rightArm";
