import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

import { HUMAN_ARM_SWING_PHASES } from "../../internal/arm-trajectory/swing/HUMAN_ARM_SWING_PHASES";
import { prepareHumanArmCarriage } from "../arm-trajectory/swing/prepareHumanArmCarriage";

/*
 * A take's carriage.
 * Parameter body: The body.
 * Parameter events: The take's named instants, seconds.
 * Parameter end: The walk's end in the posture reader's seconds.
 * Parameter posture: The take's posture before the carriage.
 * Parameter clearance: The occurrence's limit on added abduction, degrees.
 * Parameter opening: The walk's start in the posture reader's seconds.
 * Returns: Degrees of abduction per arm.
 */
export function walkCarriage(
  body: IAutoMovieMotionHumanBody,
  events: readonly IPlanEvent[],
  end: number,
  posture: IAutoMovieMotionHumanActionPlan["posture"],
  clearance: IAutoMovieMotionHumanDefault.INumbered,
  opening: number = 0,
): Record<AutoMovieHumanSide, number> {
  // The spans: the start to the first left heel strike, each stride, and
  // the last strike to the end.
  const bounds: number[] = [
    opening,
    ...events
      .filter((e: IPlanEvent): boolean => /^leftHeelStrike/.test(e.name))
      .map((e: IPlanEvent): number => e.time)
      .filter((time: number): boolean => opening < time && time < end),
    end,
  ];
  const times: number[] = [];
  for (let i: number = 1; i < bounds.length; i++) {
    const start: number = bounds[i - 1]!;
    const end: number = bounds[i]!;
    for (let k: number = 0; k < HUMAN_ARM_SWING_PHASES; k++)
      times.push(start + ((end - start) * k) / HUMAN_ARM_SWING_PHASES);
  }
  // And each footfall's toe-off and heel strike with the middle between
  // successive ones, where a swinging thigh rises furthest: a stepping turn
  // or a closing step lasts less than a stride and its swing can fall between
  // the stride's phases (a run's turning step lifted the thigh into a hanging
  // hand there, 12.6 mm).
  const footfalls: number[] = events
    .filter((e: IPlanEvent): boolean => /(HeelStrike|ToeOff)\d+$/.test(e.name))
    .map((e: IPlanEvent): number => e.time)
    .filter((time: number): boolean => opening < time && time < end)
    .sort((x: number, y: number): number => x - y);
  footfalls.forEach((time: number, i: number): void => {
    times.push(time);
    const next: number = footfalls[i + 1] ?? end;
    times.push((time + next) / 2);
  });
  if (clearance.use.overridden) times.push(end);
  return prepareHumanArmCarriage(body, ["left", "right"], undefined, clearance)(
    times,
    posture,
  );
}

/*
 * A named instant of the take, seconds.
 */
interface IPlanEvent {
  name: string;
  time: number;
}
