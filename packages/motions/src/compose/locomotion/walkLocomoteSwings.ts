import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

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
        const swing: IAutoMovieMotionHumanWalkFoot.IScheduled["swing"] =
          steps.foot(side, (left + stance.start) / 2).swing;
        if (swing !== undefined)
          swings.push({ side, off: swing.off, on: swing.on });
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
 * Prepare the place of a foot's swings among a walk's swings, which stand in
 * toe-off order, by their toe-offs; -1 where the foot has no such swing.
 */
export function prepareWalkLocomoteSwingPlace(
  swings: readonly Pick<IWalkLocomoteSwingsSwing, "side" | "off">[],
  side: AutoMovieHumanSide,
): (off: number) => number {
  const own: readonly IPlace[] = swings.flatMap(
    (
      swing: Pick<IWalkLocomoteSwingsSwing, "side" | "off">,
      place: number,
    ): IPlace[] => (swing.side === side ? [{ off: swing.off, place }] : []),
  );
  const from: (off: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      own.length,
      (index: number): number => own[index]!.off,
    );
  return (off: number): number => {
    const found: IPlace | undefined = own[from(off)];
    return found !== undefined && found.off === off ? found.place : -1;
  };
}

/*
 * A foot's swing, by its place among the walk's.
 */
interface IPlace {
  /*
   * Its toe-off, action seconds.
   */
  off: number;

  /*
   * Its place.
   */
  place: number;
}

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
  foot(
    side: AutoMovieHumanSide,
    t: number,
  ): Pick<IAutoMovieMotionHumanWalkFoot.IScheduled, "swing">;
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
   * Toe-off instant in action-local seconds.
   */
  off: number;

  /*
   * Heel-strike instant in action-local seconds.
   */
  on: number;
}
