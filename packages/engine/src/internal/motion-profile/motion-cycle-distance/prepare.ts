import type {
  IAutoMovieMotionCycle,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import type { IAffine as IMotionCycleDistanceAffine } from "./IAffine";
import type { IPhase as IMotionCycleDistancePhase } from "./IPhase";
import type { IPrepared as IMotionCycleDistancePrepared } from "./IPrepared";
import { preparePiece as motionCycleDistancePreparePiece } from "./preparePiece";
import { prepareSpan as motionCycleDistancePrepareSpan } from "./prepareSpan";

/*
 * Turns of a cycle that advances one stride per stride length along a speed
 * profile, `turns = ∫ ds / L(v)`, in closed form.
 *
 * The stride table makes `L` piecewise affine in speed, and every phase of the
 * speed profile has a constant acceleration `a`, so speed is monotone within a
 * phase and `ds = v dt = v dv / a`. Splitting a phase where its speed crosses
 * a table row leaves pieces on which `L = L0 + c v`, and there
 *
 *   ∫ v dv / (a (L0 + c v)) = (1 / a) [v0 δ / w + L0 δ^2 g(u) / w^2],
 *
 * with `δ = v1 - v0`, `w = L(v0)`, `u = c δ / w` and `g(u) = (u - log(1 + u))
 * / u^2`, the logarithmic form of the integral rearranged so that it stays
 * accurate as the slope `c` vanishes (then `g = 1/2` and the turns are `(v1^2 -
 * v0^2) / (2 a L0)`). A phase of constant speed turns `v Δt / L(v)`. Turns are
 * accumulated at each phase and stride-row crossing during preparation. A
 * read adds only the partial piece at its current speed.
 */

/**
 * Accumulate each phase's turns.
 */
export function prepare(
  profile: IAutoMovieSpeedProfile.IProfile,
  strides: readonly IAutoMovieMotionCycle.IStride[],
): IMotionCycleDistancePrepared {
  if (strides.length === 0)
    throw new Error("AutoMovieEngineMotionCycle: the stride table is empty");
  strides.forEach((row: IAutoMovieMotionCycle.IStride, k: number): void => {
    if (row.length <= 0 || row.speed < 0)
      throw new Error(
        `AutoMovieEngineMotionCycle: stride row ${k} needs a positive length and a speed of at least 0`,
      );
    if (k > 0 && row.speed <= strides[k - 1]!.speed)
      throw new Error(
        `AutoMovieEngineMotionCycle: stride row ${k}'s speed does not increase`,
      );
  });
  const piece: (speed: number) => IMotionCycleDistanceAffine = motionCycleDistancePreparePiece(
    strides,
  );
  function length(speed: number): number {
    const { base, slope }: IMotionCycleDistanceAffine = piece(speed);
    return base + slope * speed;
  }
  const phases: IMotionCycleDistancePhase[] = [];
  let total: number = 0;
  let latest: number = -Infinity;
  for (const phase of profile.phases) {
    // A nominally empty cruise can end just before the preceding phase
    // by rounding. The earlier phase still owns that exact boundary.
    if (phase.end > latest) latest = phase.end;
    const turns: (t: number) => number = motionCycleDistancePrepareSpan(
      strides,
      phase,
      piece,
      length,
    );
    const before: number = total;
    total = before + turns(phase.end - phase.start);
    phases.push({
      start: phase.start,
      turns,
      before,
      after: total,
      end: latest,
    });
  }
  return { profile, phases, total, length };
}
