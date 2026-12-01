import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_PLANNED_STEP } from "./AutoMovieMotionHumanArmPlannedData";
import { humanBendWalkNext, walkHumanBendWalk } from "./AutoMovieMotionHumanBendWalk";
import type { IHumanBendWalkSolved } from "./AutoMovieMotionHumanBendWalk";
import { motionHumanBendPreparation } from "./motionHumanBendPreparation";

/*
 * Make a primitive's elbow track (`AutoMovieMotionHumanBend.track`).
 *
 * The knots stand every `STEP` from `from`, and at `to`. A knot continued from
 * the one before it refines that one's swivel within one sweep step either way
 * (`hingedArmArticulation`'s `near`); where the refined swivel lands within the
 * refinement's resolution of that bracket's end the least strain lies beyond
 * it, so the continuation is made again from there, walking the same basin, at
 * most a full turn. A knot whose continuation leaves the allowed places, or has
 * no knot before it to continue, is solved cold. A knot with no allowed place
 * keeps none.
 *
 * A read continues from the two knots around its second, their swivels
 * interpolated linearly. Where a knot is missing, the two differ in bend
 * branch, the continued place is not allowed or no preparation was made, the
 * read is the cold solve itself, with the fallback.
 */
export function motionHumanBendTrack(
  props: IAutoMovieMotionHumanBend.ITrackProps,
): IAutoMovieMotionHumanBend.ITrack {
  const times: number[] = [];
  for (let k: number = 0; props.from + k * STEP < props.to; ++k)
    times.push(props.from + k * STEP);
  times.push(props.to);
  let knots: (IAutoMovieSwivelSeed | null)[] | undefined;

  function request(
    posture: IAutoMovieMotionHumanPosture,
    asked: IAutoMovieMotionHumanBend.IWrist,
  ): IAutoMovieMotionHumanBend.ISolve {
    return {
      body: props.body,
      posture,
      side: props.side,
      ...asked,
      fallback: props.fallback,
    };
  }
  function cold(solve: IAutoMovieMotionHumanBend.ISolve): IAutoMovieVector3 {
    return motionHumanBendPreparation(solve).solve(solve);
  }
  return {
    prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
      // A knot's seed continues from the knot before it, the sequence's own
      // step (`AutoMovieMotionHumanBendWalk`).
      const solved: (IAutoMovieSwivelSeed | null)[] = [];
      for (const t of times) {
        const posture: IAutoMovieMotionHumanPosture = before(t);
        solved.push(
          humanBendWalkNext(
            request(posture, props.goal(posture, t)),
            solved[solved.length - 1] ?? null,
          )?.seed ?? null,
        );
      }
      knots = solved;
    },
    elbow: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      asked: IAutoMovieMotionHumanBend.IWrist,
    ): IAutoMovieVector3 => {
      const solve: IAutoMovieMotionHumanBend.ISolve = request(posture, asked);
      if (knots === undefined) return cold(solve);

      // The two knots around the second; the last interval ends at `to`,
      // which may be shorter than a step.
      const k: number = Math.max(
        0,
        Math.min(times.length - 2, Math.floor((seconds - props.from) / STEP)),
      );
      const next: number = Math.min(times.length - 1, k + 1);
      const a: IAutoMovieSwivelSeed | null = knots[k]!;
      const b: IAutoMovieSwivelSeed | null = knots[next]!;
      if (a === null || b === null || a.branch !== b.branch) return cold(solve);
      const width: number = times[next]! - times[k]!;
      const share: number =
        width > 0 ? Math.min(1, Math.max(0, (seconds - times[k]!) / width)) : 0;
      const found: IHumanBendWalkSolved | null =
        walkHumanBendWalk(solve, {
          branch: a.branch,
          swivel: a.swivel + (b.swivel - a.swivel) * share,
        });
      return found === null ? cold(solve) : found.candidate.elbow;
    },
  };
}

/*
 * The knots' spacing, seconds: the frame grid the planner's holds are sampled
 * on (`AutoMovieMotionHumanArmTrajectory.STEP`).
 */
const STEP: number = HUMAN_ARM_PLANNED_STEP;
