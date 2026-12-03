import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanClimbStairs,
  IAutoMovieMotionHumanClimbStairsFlight,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLegPlacement } from "../internal/prepareHumanLegPlacement";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import type { IHumanFramePrepared } from "../../posture/internal/IHumanFramePrepared";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/*
 * The footprints of a stair climb: each foot's settled flat sole on its tread
 * at the standing lateral place, its leg placement and its sole points about
 * the ankle. `climbStairs` owns the flight and the timing.
 */

/*
 * A footprint: the foot's placement and the tread it is on, 0 for the floor.
 */
export interface IClimbStairsPrintsPrint {
  /*
   * The ankle and foot rotation, world metres.
   */
  placement: IAutoMovieMotionHumanFoot.IPlacement;

  /*
   * The tread, 1 the first; 0 for the floor before the flight.
   */
  level: number;
}

/*
 * The prepared footprints and the sole geometry they share.
 */
export interface IClimbStairsPrintsPrints {
  /*
   * Each foot's prepared leg placement.
   */
  goals: Record<
    AutoMovieHumanSide,
    (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  planted: boolean,
) => IAutoMovieHumanLimbGoal
  >;

  /*
   * Each foot's heel, ball and toe about its ankle: along the flight and in
   * height, metres.
   */
  soles: Record<AutoMovieHumanSide, IAutoMovieMotionHumanClearance.IPoint[]>;

  /*
   * The footprint of a foot on a tread.
   */
  print: Record<AutoMovieHumanSide, (level: number) => IClimbStairsPrintsPrint>;

  /*
   * The least ankle height, metres, at a position along the flight that keeps
   * every sole point of the foot on or above the given surface profile.
   */
  required: Record<
    AutoMovieHumanSide,
    (profile: (z: number) => number) => (z: number) => number
  >;
}

/*
 * One step of the schedule: the foot and the tread it goes to.
 */
export interface IClimbStairsPrintsStep {
  /*
   * The stepping foot.
   */
  side: AutoMovieHumanSide;

  /*
   * The tread it goes to, 1 the first.
   */
  level: number;
}

/*
 * A step of the schedule over its swing.
 */
export interface IClimbStairsPrintsMove extends IClimbStairsPrintsStep {
  /*
   * Its toe-off, seconds.
   */
  start: number;

  /*
   * Its tread contact, seconds.
   */
  end: number;
}

/*
 * A footprint and the step that set it, none for the entry.
 */
export interface IClimbStairsPrintsEntry {
  /*
   * The footprint.
   */
  print: IClimbStairsPrintsPrint;

  /*
   * The step.
   */
  move?: IClimbStairsPrintsMove;
}

/*
 * Dimensions needed to fit the sole's heel along the flight.
 */
export type IClimbStairsPrintsRun = Pick<
  IAutoMovieMotionHumanClimbStairsFlight.IFlight,
  "first" | "tread" | "count"
>;

/*
 * The step schedule: one foot per tread alternating from the lead, then the
 * trailing foot joins it on the last; or both feet on each tread, lead
 * first.
 * Parameter pattern: The stepping pattern.
 * Parameter count: The treads.
 * Parameter lead: The foot that steps first.
 * Returns: The steps in order.
 */
export function climbStairsPrintsSchedule(
  pattern: NonNullable<IAutoMovieMotionHumanClimbStairs.IParams["pattern"]>,
  count: number,
  lead: AutoMovieHumanSide,
): IClimbStairsPrintsStep[] {
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const steps: IClimbStairsPrintsStep[] = [];
  if (pattern === "stepOverStep") {
    for (let i: number = 1; i <= count; i++)
      steps.push({ side: i % 2 === 1 ? lead : trail, level: i });
    steps.push({ side: count % 2 === 1 ? trail : lead, level: count });
  } else
    for (let i: number = 1; i <= count; i++)
      steps.push({ side: lead, level: i }, { side: trail, level: i });
  return steps;
}

/*
 * Centre a fitting sole or place its overhang on the permitted nosing.
 * Returns: Where the heel stands along the flight on a tread, metres.
 */
export function prepareClimbStairsPrintsHeelOnTread(
  stairs: IClimbStairsPrintsRun,
  length: number,
  margin: number,
  sign: number,
): (level: number) => number {
  const { first, tread, count }: IClimbStairsPrintsRun = stairs;
  if (length <= tread - 2 * margin) {
    const ahead: number = (tread - length) / 2;
    return (level: number): number => first + (level - 1) * tread + ahead;
  }
  return (level: number): number => {
    const edge: number = first + (level - 1) * tread;
    // The last tread is the landing: it has no far edge to keep from.
    if (level === count) return edge + margin;
    return sign > 0 ? edge - margin : edge + tread + margin - length;
  };
}

/*
 * Prepare the footprints.
 * Parameter body: The canonical motion body.
 * Parameter entered: The entry's foot placements, the floor's footprints.
 * Parameter flats: The settled stance's flat foot placements.
 * Parameter stairs: The flight.
 * Parameter framed: The flight's frame.
 * Parameter sign: 1 up the flight, -1 down it.
 * Parameter margin: The least distance of a sole from a nosing, metres.
 * Returns: The footprints.
 */
export function prepareClimbStairsPrints(
  body: IAutoMovieMotionHumanBody,
  entered: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  flats: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  stairs: IAutoMovieMotionHumanClimbStairsFlight.IFlight,
  framed: IHumanFramePrepared,
  sign: number,
  margin: number,
): IClimbStairsPrintsPrints {
  function foot(
    side: AutoMovieHumanSide,
    entry: IAutoMovieMotionHumanFoot.IPlacement,
    flat: IAutoMovieMotionHumanFoot.IPlacement,
  ): IFoot {
    return prepareFoot(body, side, entry, flat, stairs, framed, sign, margin);
  }
  const left: IFoot = foot("left", entered.left, flats.left);
  const right: IFoot = foot("right", entered.right, flats.right);
  return {
    goals: { left: left.goal, right: right.goal },
    soles: { left: left.sole, right: right.sole },
    print: { left: left.print, right: right.print },
    required: { left: left.required, right: right.required },
  };
}

/*
 * One foot's share of the prepared footprints.
 */
interface IFoot {
  goal: IClimbStairsPrintsPrints["goals"]["left"];
  sole: IAutoMovieMotionHumanClearance.IPoint[];
  print: IClimbStairsPrintsPrints["print"]["left"];
  required: IClimbStairsPrintsPrints["required"]["left"];
}

/*
 * Prepare one foot's footprints.
 */
function prepareFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  entered: IAutoMovieMotionHumanFoot.IPlacement,
  flat: IAutoMovieMotionHumanFoot.IPlacement,
  stairs: IAutoMovieMotionHumanClimbStairsFlight.IFlight,
  framed: IHumanFramePrepared,
  sign: number,
  margin: number,
): IFoot {
  const ankle: IAutoMovieVector3 = flat.ankle;
  const local: IAutoMovieVector3 = framed.local(ankle);
  // The sole's heel, ball and toe about the ankle of a flat foot, along
  // the flight and in height.
  function soleOf(
    point: "heel" | "ball" | "toe",
  ): IAutoMovieMotionHumanClearance.IPoint {
    const at: IAutoMovieVector3 = prepareHumanFootPoint(body, side, point)()(
      flat,
    );
    return { z: framed.local(at).z - local.z, y: at.y - ankle.y };
  }
  const heel: IAutoMovieMotionHumanClearance.IPoint = soleOf("heel");
  const ball: IAutoMovieMotionHumanClearance.IPoint = soleOf("ball");
  const toe: IAutoMovieMotionHumanClearance.IPoint = soleOf("toe");
  const heelOn: (level: number) => number = prepareClimbStairsPrintsHeelOnTread(
    stairs,
    toe.z - heel.z,
    margin,
    sign,
  );
  return {
    goal: prepareHumanLegPlacement(body, side, flat.rotation),
    sole: [heel, ball, toe],
    print: (level: number): IClimbStairsPrintsPrint =>
      level === 0
        ? { placement: entered, level: 0 }
        : {
            placement: {
              ankle: framed.point({
                x: local.x,
                y: ankle.y + sign * level * stairs.riser,
                z: heelOn(level) - heel.z,
              }),
              rotation: flat.rotation,
            },
            level,
          },
    required:
      (profile: (z: number) => number): ((z: number) => number) =>
      (z: number): number =>
        Math.max(
          profile(z + heel.z) - heel.y,
          profile(z + ball.z) - ball.y,
          profile(z + toe.z) - toe.y,
        ),
  };
}
