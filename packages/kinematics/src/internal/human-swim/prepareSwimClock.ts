import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";

/**
 * Veloren e9bd5eb, voxygen/anim/src/character/swim.rs:50-71.
 * At zero translation the animation rate is one. The angular rate is
 * inversely proportional to the skeleton scale. Retarget at unit height
 * variation using measured stature (common/src/comp/body/humanoid.rs:106).
 */
export function prepareSwimClock(
  { props }: Extract<IHumanAction.Part, { type: "swim" }>, stature: number | undefined, phaseCount: number,
) {
  const { rhythm, cycles, path, turn, water } = props;
  if (!rhythm)
    return motionFailure("motion.swim", "service", props.stroke, "a sourced stroke cycle",
      "No joint trajectory and cadence are declared for this stroke.", ["props", "stroke"]);
  if (path !== undefined || (turn !== undefined && turn !== 0))
    return motionFailure("motion.swim", "service", props.stroke, "an in-place water rhythm",
      "This rhythm provides no horizontal propulsion or heading change.", ["props", "path"]);
  if (!cycles || !Number.isSafeInteger(cycles) || cycles < 1 || cycles !== phaseCount)
    return motionFailure("motion.swim", "range", cycles ?? null, "one phase per complete cycle",
      "The stroke count cannot form a cycle clock.", ["props", "cycles"]);
  const { sweep, alternate, kick } = rhythm;
  if (!(stature && stature > 0 && rhythm.rate > 0 && rhythm.stature > 0 && kick.excursion > 0 &&
      [sweep, alternate, kick].every((wave) => Number.isSafeInteger(wave.beats) && wave.beats > 0 &&
        Number.isFinite(wave.phase)) &&
      [sweep.bias, sweep.amplitude, alternate.amplitude, kick.excursion, water ?? 0].every(Number.isFinite)))
    return motionFailure("motion.swim", "range", stature ?? null, "measured stature and a finite periodic rhythm",
      "The body or stroke dimensions cannot define a complete cycle.");
  const period = 2 * Math.PI * (stature / rhythm.stature) / rhythm.rate;
  const seconds = cycles * period;
  if (!(period > 0 && Number.isFinite(seconds)))
    return motionFailure("motion.swim", "timing", period, "a finite cycle",
      "The swimming period cannot be represented.");
  const anchors: Record<string, number> = Object.create(null);
  for (let i = 0; i < cycles; ++i) anchors["stroke" + (i + 1)] = i * period;
  anchors.relax = seconds;
  // Use the placed phase boundaries so pace and pins apply to events
  // and playback together, even when summing many periods rounds.
  function place(plan: IPhasePlan) {
    const placed: Record<string, number> = Object.create(null);
    let t = 0;
    for (const [i, span] of plan.spans.entries()) {
      placed["stroke" + (i + 1)] = t;
      t += span;
    }
    placed.relax = plan.seconds;
    return { seconds: plan.seconds, anchors: placed,
      events: Object.entries(placed).map(([name, filmSecond]) => ({ name, filmSecond })) };
  }
  return { success: true as const, value: { seconds, anchors, cycles, place } };
}
