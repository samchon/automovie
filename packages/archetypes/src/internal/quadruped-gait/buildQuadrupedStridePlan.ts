import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { reinBackPhaseEquineFootwork } from "../equine-footing/reinBackPhaseEquineFootwork";
import type { IQuadrupedRideClockClock } from "../quadruped-placement/IQuadrupedRideClockClock";
import type { IQuadrupedStridePlanMoved } from "./IQuadrupedStridePlanMoved";
import type { IQuadrupedStridePlanPlan } from "./IQuadrupedStridePlanPlan";
import type { IQuadrupedStridePlanPreparedStride } from "./IQuadrupedStridePlanPreparedStride";
import type { IQuadrupedStridePlanStride } from "./IQuadrupedStridePlanStride";
import { QUADRUPED_STRIDE_PLAN_STEPS } from "./QUADRUPED_STRIDE_PLAN_STEPS";
import type { QuadrupedStridePlanDecide } from "./QuadrupedStridePlanDecide";
import { admitQuadrupedPhase } from "./admitQuadrupedPhase";
import { phaseQuadrupedGaitArchetype } from "./phaseQuadrupedGaitArchetype";
import { shiftQuadrupedGaitChange } from "./shiftQuadrupedGaitChange";

/**
 * Build the phase table and stride decisions on a prepared clock.
 * @param species The ride's species and table.
 * @param clock The prepared clock, including any holds.
 * @param decide The stride decision.
 * @param initial The stride assumed before the trajectory.
 * @param moved Landings moved by technique planners.
 * @returns The plan.
 * @throws {AutoMovieArchetypeRefusal} Through `admitQuadrupedPhase` for an
 * unrepresentable advance.
 * @throws {RangeError} When moved landings stop a hoof's landings increasing.
 */
export function buildQuadrupedStridePlan(
  species: AutoMovieArchetypeQuadruped.ISpecies,
  clock: IQuadrupedRideClockClock,
  decide: QuadrupedStridePlanDecide,
  initial: IQuadrupedStridePlanStride,
  moved: readonly IQuadrupedStridePlanMoved[] = [],
): IQuadrupedStridePlanPlan {
  const step: number = (clock.movingEnd - clock.start) / QUADRUPED_STRIDE_PLAN_STEPS;
  function prepared(stride: IQuadrupedStridePlanStride): IQuadrupedStridePlanPreparedStride {
    return { ...stride, timing: clock.timing[stride.gait] };
  }
  const first: IQuadrupedStridePlanPreparedStride = prepared(
    decide(clock.at(clock.start), initial),
  );
  const strides: IQuadrupedStridePlanPreparedStride[] = [
    first,
    prepared(decide(clock.at(clock.start), first)),
  ];
  const phases: number[] = [0];
  for (let i: number = 0; i < QUADRUPED_STRIDE_PLAN_STEPS; i++) {
    const current: IQuadrupedStridePlanPreparedStride = strides[Math.floor(
      phases[i]!,
    )]!;
    const next: number = admitQuadrupedPhase(
      species.archetype,
      phases[i]!,
      step,
      current.timing(
        clock.filmAt(clock.start + (i + 0.5) * step),
      ).stride,
      QUADRUPED_STRIDE_PLAN_STEPS,
    );
    for (let n: number = Math.floor(phases[i]!) + 1; n <= next; n++)
      strides[n + 1] = prepared(decide(
        clock.at(
          clock.filmAt(
            clock.start + (i + (n - phases[i]!) / (next - phases[i]!)) * step,
          ),
        ),
        strides[n]!,
      ));
    phases.push(next);
  }
  const overrides: Map<string, number> = new Map(
    moved.map((entry: IQuadrupedStridePlanMoved): [string, number] => [
      `${entry.limb}:${entry.index}`,
      entry.phase,
    ]),
  );
  function strideOf(index: number): IQuadrupedStridePlanPreparedStride {
    return strides[Math.max(0, Math.min(strides.length - 1, index))]!;
  }
  function secondsAtPhase(phase: number): number {
    let low: number = 0;
    let high: number = QUADRUPED_STRIDE_PLAN_STEPS;
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (phases[middle]! <= phase) low = middle;
      else high = middle;
    }
    return clock.filmAt(
      clock.start +
        (low + (phase - phases[low]!) / (phases[high]! - phases[low]!)) *
          step,
    );
  }
  // Each change of gait or lead turns the landing pattern by a shift chosen at its stride start, so no swing is stretched or squeezed past the steady spans of the two gaits (`shiftQuadrupedGaitChange`); the shift holds until the next change.
  const shifts: number[] = [0];
  for (let n: number = 1; n < strides.length; n++) {
    const t: number = secondsAtPhase(
      Math.min(n, phases[QUADRUPED_STRIDE_PLAN_STEPS]!),
    );
    shifts.push(
      shifts[n - 1]! +
        shiftQuadrupedGaitChange(
          species,
          strides[n - 1]!,
          strides[n]!,
          strides[n - 1]!.timing(t),
          strides[n]!.timing(t),
        ),
    );
  }
  function landing(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    index: number,
  ): number {
    const stride: IQuadrupedStridePlanStride = strideOf(index);
    return (
      overrides.get(`${limb}:${index}`) ??
      index +
        shifts[Math.max(0, Math.min(shifts.length - 1, index))]! +
        (stride.reinBack
          ? reinBackPhaseEquineFootwork(limb)
          : phaseQuadrupedGaitArchetype(species, stride, limb))
    );
  }
  for (const entry of moved)
    if (
      landing(entry.limb, entry.index - 1) >= entry.phase ||
      entry.phase >= landing(entry.limb, entry.index + 1)
    )
      throw new RangeError(
        `A moved ${entry.limb} landing must stay between its neighbours`,
      );
  return {
    total: phases[QUADRUPED_STRIDE_PLAN_STEPS]!,
    strideOf,
    phaseAt: (t: number): number => {
      const at: number = Math.max(
        0,
        Math.min(QUADRUPED_STRIDE_PLAN_STEPS, (clock.movingAt(t) - clock.start) / step),
      );
      const i: number = Math.min(QUADRUPED_STRIDE_PLAN_STEPS - 1, Math.floor(at));
      return phases[i]! + (phases[i + 1]! - phases[i]!) * (at - i);
    },
    secondsAt: secondsAtPhase,
    landing,
    latest: (
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
      phase: number,
    ): number => {
      let m: number = Math.floor(phase);
      while (landing(limb, m + 1) <= phase) m++;
      while (landing(limb, m) > phase) m--;
      return m;
    },
  };
}
