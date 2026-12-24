import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import { surfaceStroke } from "./surfaceStroke";

/** The cycle clock of a stroke, from its declared rhythm or its named stroke. */
export function prepareSwimClock(
  { props }: Extract<IHumanAction.Part, { type: "swim" }>, phaseCount: number,
) {
  const { cycles, path, turn, rhythm } = props;
  const named = rhythm === undefined ? surfaceStroke(props.stroke) : undefined;
  if (!rhythm && props.stroke === "treadWater")
    return motionFailure("motion.swim", "service", null, "a declared rhythm",
      "Treading water has no movement of its own. Declare its period and joints.", ["props", "rhythm"]);
  if (!rhythm && !named)
    return motionFailure("motion.swim", "service", props.stroke, "a sourced stroke cycle",
      "No joint trajectory and cadence are declared for this stroke.", ["props", "stroke"]);
  if (path !== undefined || (turn !== undefined && turn !== 0))
    return motionFailure("motion.swim", "service", props.stroke, "an in-place water rhythm",
      "This rhythm provides no horizontal propulsion or heading change.", ["props", "path"]);
  if (
    !cycles ||
    !Number.isSafeInteger(cycles) ||
    cycles < 1 ||
    cycles !== phaseCount
  )
    return motionFailure("motion.swim", "range", cycles ?? null, "one phase per complete cycle",
      "The stroke count cannot form a cycle clock.", ["props", "cycles"]);
  let period: number;
  if (rhythm) {
    if (!(rhythm.period >
      0) || !rhythm.joints.length || rhythm.joints.some((
      { flexion, abduction, twist },
    ) =>
      [flexion, abduction, twist].some((signal) => signal?.waves?.some((
        { beats },
      ) =>
        !Number.isSafeInteger(beats) || beats < 1))))
      return motionFailure("motion.swim", "range", rhythm.period, "a positive period and moving joints with whole beats",
        "The rhythm does not form a complete cycle.", ["props", "rhythm"]);
    period = rhythm.period;
  } else {
    period = named!.period;
  }
  const seconds: number = cycles * period;
  // Detect own-arithmetic overflow of the computed cycle period or total duration.
  if (period <= 0 || period === Infinity || seconds === Infinity)
    return motionFailure("motion.swim", "timing", period, "a finite cycle",
      "The swimming period cannot be represented.");
  const anchors: Record<string, number> = Object.create(null);
  for (let i: number = 0; i < cycles; ++i)
    anchors["stroke" +
    (i +
    1)] = i * period;
  anchors.relax = seconds;
  // Use the placed phase boundaries so pace and pins apply to events
  // and playback together, even when summing many periods rounds.
  function place(plan: IPhasePlan) {
    const placed: Record<string, number> = Object.create(null);
    let t: number = 0;
    for (let i: number = 0; i < plan.spans.length; ++i) {
      placed["stroke" + (i + 1)] = t;
      t += plan.spans[i]!;
    }
    placed.relax = plan.seconds;
    return {
      seconds: plan.seconds,
      anchors: placed,
      events: Object.entries(placed).map(([name, filmSecond]) => ({
        name,
        filmSecond,
      })),
    };
  }
  return { success: true as const, value: { seconds, anchors, cycles, place } };
}
