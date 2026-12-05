import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { reinBackPhaseEquineFootwork } from "../equine-footing/reinBackPhaseEquineFootwork";
import type { IQuadrupedRideClockClock } from "../quadruped-placement/IQuadrupedRideClockClock";
import { admitQuadrupedPhase } from "./admitQuadrupedPhase";

import type { QuadrupedStridePlanDecide } from "./QuadrupedStridePlanDecide";
import type { IQuadrupedStridePlanStride } from "./IQuadrupedStridePlanStride";
import type { IQuadrupedStridePlanMoved } from "./IQuadrupedStridePlanMoved";
import type { IQuadrupedStridePlanPlan } from "./IQuadrupedStridePlanPlan";
import { QUADRUPED_STRIDE_PLAN_STEPS } from "./QUADRUPED_STRIDE_PLAN_STEPS";
import type { IQuadrupedStridePlanPreparedStride } from "./IQuadrupedStridePlanPreparedStride";
import { QUADRUPED_STRIDE_PLAN_LIMBS } from "./QUADRUPED_STRIDE_PLAN_LIMBS";

/**
 * Build the phase table and stride decisions on a prepared clock.
 * Parameter species: The ride's species and table.
 * Parameter clock: The prepared clock, including any holds.
 * Parameter decide: The stride decision.
 * Parameter initial: The stride assumed before the trajectory.
 * Parameter moved: Landings moved by technique planners.
 * Returns: The plan.
 * Through `admitQuadrupedPhase` for an
 * unrepresentable advance.
 * When moved landings stop a hoof's landings increasing.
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
    const current: IQuadrupedStridePlanPreparedStride = strides[Math.floor(phases[i]!)]!;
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
  // Each change of gait or lead turns the landing pattern by a shift chosen at its stride start, so no swing is stretched or squeezed past the steady spans of the two gaits (`gaitChangeShift`); the shift holds until the next change.
  const shifts: number[] = [0];
  for (let n: number = 1; n < strides.length; n++) {
    const t: number = secondsAtPhase(Math.min(n, phases[QUADRUPED_STRIDE_PLAN_STEPS]!));
    shifts.push(
      shifts[n - 1]! +
        gaitChangeShift(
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
          : AutoMovieArchetypeQuadrupedGait.phase(species, stride, limb))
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

/**
 * The turn of the landing pattern at a change of gait or lead: the shift, in
 * strides, added to every landing from the new stride on.
 *
 * A hoof that landed in the stride before lands next at one stride plus the
 * new pattern's phase less the old one's, plus the shift. Its swing in
 * between runs from the old stance's duty to that landing; a steady gait
 * swings for one less its own duty, so the swing may take any span between
 * the two gaits' steady spans of that hoof, and no longer or shorter. Each
 * hoof allows an interval of shifts; the shift nearest zero in the
 * intersection of the four is taken, so a change whose natural pattern
 * already fits is left as it is. Where the four intervals do not meet (the
 * patterns cannot all fit), the middle of the gap between the tightest lower
 * and upper bounds spreads the excess evenly.
 *
 * The description of a gait by each foot's duty factor and the phase of its
 * landing in the stride is Hildebrand's (M. Hildebrand, "Symmetrical gaits of
 * horses", Science 150(3697):701-708, 1965; "Analysis of asymmetrical gaits",
 * Journal of Mammalogy 58(2):131-156, 1977). A change of gait is a change of
 * those phases and duties, and a foot's swing is the stride less its duty, so
 * the swing across a change is bounded by the two gaits' own values.
 * Parameter species: The ride's species and table.
 * Parameter was: The stride before the change.
 * Parameter will: The stride after it.
 * Parameter before: The old gait's timing at the change.
 * Parameter after: The new gait's timing at the change.
 * Returns: The shift in strides; zero when nothing changes or a rein-back is
 * involved.
 */
function gaitChangeShift(
  species: AutoMovieArchetypeQuadruped.ISpecies,
  was: IQuadrupedStridePlanStride,
  will: IQuadrupedStridePlanStride,
  before: AutoMovieArchetypeQuadrupedGait.ITiming,
  after: AutoMovieArchetypeQuadrupedGait.ITiming,
): number {
  if (was.reinBack || will.reinBack) return 0;
  if (
    was.gait === will.gait &&
    (was.lead === will.lead ||
      !AutoMovieArchetypeQuadrupedGait.LEADED.includes(will.gait))
  )
    return 0;
  let low: number = -Infinity;
  let high: number = Infinity;
  for (const limb of QUADRUPED_STRIDE_PLAN_LIMBS) {
    const hind: boolean = limb.endsWith("Hind");
    const dutyWas: number = hind
      ? (before.hindDuty ?? before.duty)
      : before.duty;
    const dutyWill: number = hind
      ? (after.hindDuty ?? after.duty)
      : after.duty;
    const natural: number =
      1 +
      AutoMovieArchetypeQuadrupedGait.phase(species, will, limb) -
      AutoMovieArchetypeQuadrupedGait.phase(species, was, limb) -
      dutyWas;
    low = Math.max(low, Math.min(1 - dutyWas, 1 - dutyWill) - natural);
    high = Math.min(high, Math.max(1 - dutyWas, 1 - dutyWill) - natural);
  }
  if (low <= 0 && 0 <= high) return 0;
  return low <= high ? (low > 0 ? low : high) : (low + high) / 2;
}
