import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";
import type { IWalkStepFootFlight } from "./walkStepFoot";
import type { IWalkStepsPlanResult } from "./walkSteps";

/*
 * Enumerate every swing of the schedule: the one landing in each stance that
 * begins after the start, read from the foot's schedule between that stance and
 * the one before it, so each carries the schedule's own toe-off and heel-strike
 * seconds.
 * Parameter steps: The walk's step schedule.
 * Returns: The swings of both feet in toe-off order.
 */
export function walkLocomoteSwings(
  steps: IWalkLocomoteSwingsSteps,
): IWalkLocomoteSwingsSwing[] {
  const swings: IWalkLocomoteSwingsSwing[] = [];
  for (const side of ["left", "right"] as const) {
    let left: number = 0;
    for (const stance of steps.stances) {
      if (stance.side !== side) continue;
      if (stance.start > 0) {
        const swing: IWalkStepFootFlight | undefined = steps.foot(
          side,
          (left + stance.start) / 2,
        ).swing;
        if (swing !== undefined)
          swings.push({
            side,
            place: swing.place,
            off: swing.off,
            on: swing.on,
          });
      }
      left = stance.end;
    }
  }
  return swings.sort(
    (a: IWalkLocomoteSwingsSwing, b: IWalkLocomoteSwingsSwing): number =>
      a.off - b.off,
  );
}

/*
 * Index prepared swings by each footfall's place in its foot's schedule.
 */
export function walkLocomoteSwingPlaces(
  swings: readonly IWalkLocomoteSwingsSwing[],
): IWalkLocomoteSwingPlaces {
  const places: Record<AutoMovieHumanSide, (number | undefined)[]> = {
    left: [],
    right: [],
  };
  swings.forEach(({ side, place }, index) => {
    places[side][place] ??= index;
  });
  return places;
}

export type IWalkLocomoteSwingPlaces = Readonly<
  Record<AutoMovieHumanSide, readonly (number | undefined)[]>
>;

/*
 * The swings of a walk's step schedule, enumerated once as the walk is planned
 * so every swing's constants are prepared before any second is read.
 */

/*
 * What the swings read of a step schedule: its stances and each foot's
 * swing.
 */
export interface IWalkLocomoteSwingsSteps {
  /*
   * The stances of both feet, in order.
   */
  stances: readonly Pick<
    IAutoMovieMotionHumanWalkSteps.IStance,
    "side" | "start" | "end"
  >[];

  /*
   * A foot's swing at a second, absent while it stands.
   */
  foot: IWalkStepsPlanResult["foot"];
}

/*
 * One foot's swing between two of its stances, action seconds.
 */
export interface IWalkLocomoteSwingsSwing {
  /*
   * The swinging foot.
   */
  side: AutoMovieHumanSide;

  /*
   * Its place among that foot's footfalls.
   */
  place: number;

  /*
   * Toe-off instant in action-local seconds.
   */
  off: number;

  /*
   * Heel-strike instant in action-local seconds.
   */
  on: number;
}
