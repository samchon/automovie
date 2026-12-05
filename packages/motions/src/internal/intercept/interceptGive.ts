import { AutoMovieEngineMotionOscillator, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanIntercept, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanDefault, IAutoMovieMotionOscillator, IAutoMovieVector3, AutoMovieHumanSide, IAutoMovieMotionHumanPreparedLimb, IAutoMovieMotionHumanPreparedCurve, IAutoMovieMotionHumanPreparedInput } from "@automovie/interface";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { HUMAN_INTERCEPT_ZERO as ZERO } from "../reach-placement/HUMAN_INTERCEPT_ZERO";
import { readHumanNumericDefault as defaulted } from "../reach-placement/readHumanNumericDefault";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { SETTLED } from "./SETTLED";
import type { IHeld } from "./IHeld";
import { prepareHeldAt } from "./prepareHeldAt";
import type { IGiven } from "./IGiven";
import { prepareGiven } from "./prepareGiven";

/**
 * The hands carried along the incoming velocity after the contact and back,
 * absorbing the prop's momentum: the "give" of a catch.
 */
export function interceptGive<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.IGive<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const frequency: IAutoMovieMotionHumanDefault.INumbered = defaulted(
    context,
    "give.frequency",
  );
  const damping: IAutoMovieMotionHumanDefault.INumbered = defaulted(
    context,
    "give.damping",
  );
  const spring: IAutoMovieMotionOscillator.ISpring = {
    frequency: frequency.value,
    damping: damping.value,
  };
  const depth: IAutoMovieMotionHumanDefault.INumbered = defaulted(
    context,
    "give.depth",
  );
  const turn: IAutoMovieMotionOscillator.IPeak =
    AutoMovieEngineMotionOscillator.peak(spring);
  const start: number = props.intercept.time;
  const end: number =
    props.end === undefined ? props.phases.end : props.phases.time(props.end);
  if (!(end > start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "until",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: props.phases.end,
        unit: "s",
        open: "minimum",
      },
      reason: `the give ends at ${end.toFixed(3)} s, not after the meeting at ${start.toFixed(3)} s`,
      fix: "end the give at an instant after the contact",
    });
  // The hands start along the object's incoming velocity at its speed, or
  // slower where that speed would carry them past the give's depth: the
  // excursion is linear in the initial rate (`peak`).
  const speed: number = AutoMovieEngineVector3.length(
    props.intercept.velocity,
  );
  const rate: IAutoMovieVector3 =
    speed === 0
      ? ZERO
      : AutoMovieEngineVector3.scale(
          props.intercept.velocity,
          Math.min(speed, depth.value / turn.reach) / speed,
        );
  const settled: number = AutoMovieEngineMotionOscillator.settling({
    ...spring,
    share: SETTLED,
  });
  // The response keyed at the meeting, at its turn (a stop: its rate is
  // zero there) and where it has settled, those inside the window.
  const times: number[] = [
    start,
    start + turn.time,
    start + settled,
  ].filter(
    (time: number, i: number, all: number[]): boolean =>
      time <= end && (i === 0 || time > all[i - 1]!),
  );
  // The give holds its full weight and lets go over the response's settling
  // time, or over the whole window when that is shorter, so the weight's
  // fall meets a hand already back at rest within `SETTLED` of its peak.
  const release: number = end - Math.min(end - start, settled);
  const weight: AutoMovieEngineMotionKeyCurve.IKey[] = [
    { time: start, value: 1 },
    ...(release > start ? [{ time: release, value: 1 }] : []),
    { time: end, value: 0 },
  ].map(
    (key: { time: number; value: number }): AutoMovieEngineMotionKeyCurve.IKey => ({
      type: "stop",
      ...key,
    }),
  );
  const advance: ReturnType<
    typeof AutoMovieEngineMotionOscillator.prepareAdvance
  > = AutoMovieEngineMotionOscillator.prepareAdvance({
    ...spring,
    state: { value: ZERO, rate },
  });
  const shifts: Map<number, IAutoMovieVector3> = new Map();
  function shiftAt(time: number): IAutoMovieVector3 {
    const prepared: IAutoMovieVector3 | undefined = shifts.get(time);
    if (prepared !== undefined) return prepared;
    const shift: IAutoMovieVector3 = advance(time - start).value;
    shifts.set(time, shift);
    return shift;
  }
  const held: IHeld[] = props.sides.map(
    (side: AutoMovieHumanSide, i: number): IHeld =>
      prepareHeldAt(context, side, i)(start),
  );
  return prepareHumanPart({
    tracks: held.map(
      (hand: IHeld): IAutoMovieMotionHumanPreparedLimb => {
        const given: IGiven = prepareGiven(context, hand, shiftAt);
        return prepareHumanLimbTrack({
          start,
          end,
          weight,
          body: context.body,
          limb: hand.beneath.limb,
          ...(hand.beneath.input === undefined
            ? {}
            : { input: hand.beneath.input.name }),
          keys: times.map(
            (t: number): IHumanLimbKey => given.key(t, t === start),
          ),
          position: (): IAutoMovieMotionHumanPreparedCurve =>
            given.position(times, end),
          command: "AutoMovieMotionHumanIntercept.give",
          ...(context.work === undefined ? {} : { work: context.work }),
        });
      },
    ),
    inputs: held.flatMap(
      (hand: IHeld): IAutoMovieMotionHumanPreparedInput[] =>
        hand.beneath.input === undefined ? [] : [hand.beneath.input],
    ),
    events: [
      {
        name: "secured",
        time: Math.min(props.phases.end, start + turn.time),
      },
    ],
    // The meeting's own reads travel with the give that follows it.
    defaults: [
      ...props.intercept.defaults,
      frequency.use,
      damping.use,
      depth.use,
    ],
    variations: props.intercept.variations,
  });
}
