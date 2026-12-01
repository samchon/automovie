import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { HumanArmSwing } from "../../posture/internal/HumanArmSwing";

/*
 * A take's carriage.
 * Parameter body: The body.
 * Parameter events: The take's named instants, seconds.
 * Parameter duration: The take's seconds.
 * Parameter posture: The take's posture before the carriage.
 * Parameter resolution: Optional same-person FK loan for the actual synchronous
 * phase observations.
 * Parameter projection: Optional genuine same-body ROM loan, never retained in the
 * numeric carriage.
 * Returns: Degrees of abduction per arm.
 */
export function walkCarriage(
  body: IAutoMovieMotionHumanBody,
  events: readonly IOfEventsItem[],
  duration: number,
  posture: IAutoMovieMotionHumanActionPlan["posture"],
  resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
  projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
): Record<AutoMovieHumanSide, number> {
  // The spans: the start to the first left heel strike, each stride, and
  // the last strike to the end.
  const bounds: number[] = [
    0,
    ...events
      .filter((e: IOfBoundsE): boolean => /^leftHeelStrike/.test(e.name))
      .map((e: IOfBoundsE2): number => e.seconds)
      .filter((s: number): boolean => s > 0 && s < duration),
    duration,
  ];
  const times: number[] = [];
  for (let i: number = 1; i < bounds.length; i++) {
    const a: number = bounds[i - 1]!;
    const b: number = bounds[i]!;
    for (let k: number = 0; k < HumanArmSwing.PHASES; k++)
      times.push(a + ((b - a) * k) / HumanArmSwing.PHASES);
  }
  // And each footfall's toe-off and heel strike with the middle between
  // successive ones, where a swinging thigh rises furthest: a stepping turn
  // or a closing step lasts less than a stride and its swing can fall between
  // the stride's phases (a run's turning step lifted the thigh into a hanging
  // hand there, 12.6 mm).
  const footfalls: number[] = events
    .filter((e: IOfBoundsE): boolean => /(HeelStrike|ToeOff)\d+$/.test(e.name))
    .map((e: IOfBoundsE2): number => e.seconds)
    .filter((s: number): boolean => s > 0 && s < duration)
    .sort((x: number, y: number): number => x - y);
  footfalls.forEach((s: number, i: number): void => {
    times.push(s);
    const next: number = footfalls[i + 1] ?? duration;
    times.push((s + next) / 2);
  });
  return HumanArmSwing.carriage(
    body,
    times,
    posture,
    ["left", "right"],
    resolution,
    projection,
  );
}

/*
 * The record of `IOfBoundsE2`'s site.
 */
type IOfBoundsE2 = { seconds: number };

/*
 * The record of `IOfBoundsE`'s site.
 */
type IOfBoundsE = { name: string };

/*
 * The record of `IOfEventsItem`'s site.
 */
type IOfEventsItem = { name: string; seconds: number };
