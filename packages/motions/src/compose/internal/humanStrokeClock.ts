import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanStrokeClock } from "./IHumanStrokeClock";

/*
 * A repeated stroke, the one generator behind `AutoMovieMotionHumanRepeat.of`
 * and `AutoMovieMotionHumanReach`'s stroke stage (G28): the cycles' clock, the
 * out-and-back share each cycle swings by, the cycles' varied amplitudes and
 * periods, the decisive instants, and, for an arm, the limb goal at a second.
 *
 * The window [start, end] is split into `count` cycles whose periods vary by
 * the performer (each read through `AutoMovieMotionHumanVariation.quantity`
 * with the cycle as its own key) and are scaled to fill the window exactly.
 * Each cycle swings out and back by the minimum-jerk share (Flash and Hogan
 * 1985) of each half, so the stroke rests at every turn and every cycle's
 * ends, and a cycle's amplitude, which changes only where the swing is zero,
 * adds no step. The amplitude is the envelope times the performer's
 * cycle-to-cycle scatter, which only shortens a stroke (Bril et al. 2010:
 * 12 % for a novice, 3 % for an elite), so the nominal stroke bounds every
 * varied one and a refusal judged on it never depends on the seed.
 */

/*
 * The cycles' clock over a window. Refuses with `parameter` (axis `count`)
 * for a count that is not a positive whole number, and (axis `until`) for a
 * window that does not move forward.
 */
export function humanStrokeClock(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    count: number;
    start: number;
    end: number;
    envelope?: "flat" | "sine2";
  },
): IHumanStrokeClock {
  if (!Number.isInteger(props.count) || props.count < 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: props.count,
      reason:
        "a repeated stroke makes a whole number of cycles, at least one",
      fix: "give a positive whole count",
    });
  if (!(props.end > props.start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "until",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: props.start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "a repeated stroke's last cycle ends after its first begins",
      fix: "name an end instant after the start instant",
    });
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const periods: number[] = [];
  const amplitudes: number[] = [];
  for (let n: number = 0; n < props.count; ++n) {
    const period: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, {
        range: { ...PERIOD, key: `${PERIOD.key}.${n}` },
      });
    const amplitude: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, {
        range: { ...AMPLITUDE, key: `${AMPLITUDE.key}.${n}` },
      });
    variations.push(period.use, amplitude.use);
    periods.push(period.value);
    // Folded about the nominal stroke: the scatter only shortens it.
    const scattered: number = 1 - Math.abs(amplitude.value - 1);
    const envelope: number =
      props.envelope === "sine2"
        ? Math.sin((Math.PI * (n + 0.5)) / props.count) ** 2
        : 1;
    amplitudes.push(envelope * scattered);
  }
  const total: number = periods.reduce((a: number, b: number) => a + b, 0);
  const bounds: number[] = [props.start];
  let elapsed: number = 0;
  periods.forEach((period: number, n: number): void => {
    elapsed += period;
    bounds.push(
      n === props.count - 1
        ? props.end
        : props.start + ((props.end - props.start) * elapsed) / total,
    );
  });
  return { bounds, amplitudes, variations };
}

/*
 * The cycle-to-cycle amplitude of a repeated stroke as a share of its nominal
 * extent: nominal for every performer, scattered 12 % for a novice and 3 % for
 * an elite, all of it trial to trial.
 */
const AMPLITUDE: IAutoMovieMotionHumanVariation.IRange = {
  key: "repeat.amplitude",
  novice: 1,
  elite: 1,
  unit: "",
  source: {
    type: "cited",
    citation:
      "Bril, Rein, Nonaka, Wenban-Smith and Dietrich 2010, J Exp Psychol Hum Percept Perform 36(4):825-839, amplitude CV of experts and novices",
  },
  scatter: [0.12, 0.03],
  style: 0,
};

/*
 * The cycle-to-cycle period of a repeated stroke as a share of the mean, all
 * of it trial to trial.
 */
const PERIOD: IAutoMovieMotionHumanVariation.IRange = {
  key: "repeat.period",
  novice: 1,
  elite: 1,
  unit: "",
  axis: "timing",
  source: {
    type: "provisional",
    missing:
      "the cycle-to-cycle period CV of a repeated hand stroke for a novice and an elite",
  },
  scatter: [0.06, 0.02],
  style: 0,
};
