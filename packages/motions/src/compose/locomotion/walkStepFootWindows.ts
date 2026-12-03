import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkStepFootStep } from "./IWalkStepFootStep";

/*
 * The named instants and each foot's stance spans of a walk's footfalls.
 * Parameter steps: The footfalls, in order.
 * Parameter last: The last footfall, seconds.
 * Parameter duration: The walk's length, seconds.
 * Returns: Each foot's numbered toe-offs and heel strikes with the last
 * footfall and the arrival, in time order, and each foot's stances from the
 * start to the end.
 */
export function walkStepFootWindows(
  steps: readonly IWalkStepFootStep[],
  last: number,
  duration: number,
): IWindowsResult {
  let left: number = 0;
  let right: number = 0;
  const events: IWindowsEvent[] = [];
  for (const { side, toeOff, heelStrike } of steps) {
    const count: number = side === "left" ? ++left : ++right;
    events.push(
      { name: `${side}ToeOff${count}`, time: toeOff },
      { name: `${side}HeelStrike${count}`, time: heelStrike },
    );
  }
  events.push(
    { name: "lastFootfall", time: last },
    { name: "arrive", time: duration },
  );
  events.sort((a: IWindowsEvent, b: IWindowsEvent): number => a.time - b.time);
  const stances: IWindowsStance[] = [];
  for (const side of ["left", "right"] as const) {
    let landed: IWindowsLanding = { start: 0 };
    for (const step of steps) {
      if (step.side !== side) continue;
      // A foot entered in the air swings from the start: no stance before it.
      if (step.toeOff > landed.start)
        stances.push({ side, ...landed, end: step.toeOff });
      landed = {
        start: step.heelStrike,
        ...(step.inPlace === true ? { inPlace: true } : {}),
      };
    }
    stances.push({ side, ...landed, end: duration });
  }
  return { events, stances };
}

interface IWindowsResult {
  events: IWindowsEvent[];
  stances: IWindowsStance[];
}

interface IWindowsStance extends IWindowsLanding {
  side: AutoMovieHumanSide;
  end: number;
}

interface IWindowsLanding {
  start: number;
  inPlace?: true;
}

interface IWindowsEvent {
  name: string;
  time: number;
}
