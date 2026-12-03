import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareWalkLegHeelRise } from "../locomotion/walkLeg";
import { WALK_LEG_ROCKER } from "../locomotion/walkLeg";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";
import type { IClimbStairsPrintsEntry } from "./climbStairsPrints";

/*
 * Bind rigid stair rocker geometry to each material footprint.
 * Parameter body: The unchanged occupant and its sole sockets.
 * Parameter prints: Each foot's fixed placements at tread contacts.
 * Returns: Each foot's rockers, on its prints and at a swinging placement.
 */
export function prepareClimbStairsRocker(
  body: IAutoMovieMotionHumanBody,
  prints: Readonly<
    Record<AutoMovieHumanSide, readonly IClimbStairsPrintsEntry[]>
  >,
): Record<AutoMovieHumanSide, IClimbStairsRockerFoot> {
  return {
    left: prepareFoot(body, "left", prints.left),
    right: prepareFoot(body, "right", prints.right),
  };
}

/*
 * One foot's rockers.
 */
function prepareFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  prints: readonly IClimbStairsPrintsEntry[],
): IClimbStairsRockerFoot {
  const ballOf: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 = prepareHumanFootPoint(body, side, "mtp")();
  const riseOf: ReturnType<typeof prepareWalkLegHeelRise> =
    prepareWalkLegHeelRise(body, side);
  const pivotOf: ReturnType<typeof prepareHumanFootPivot> =
    prepareHumanFootPivot(body, side, "mtp");
  /*
   * The rigid forefoot and rocker geometry of one placement.
   */
  function prepareAt(
    placement: IAutoMovieMotionHumanFoot.IPlacement,
  ): ClimbStairsRocker {
    const { heading, pitch }: IHumanFootHeadingPitch = humanFootHeadingPitch(
      placement.rotation,
    );
    const ball: IAutoMovieVector3 = ballOf(placement);
    const rise: ReturnType<typeof riseOf> = riseOf(
      ball,
      heading,
      WALK_LEG_ROCKER,
    );
    const turned: ReturnType<typeof pivotOf> = pivotOf(ball, heading);
    return (
      hip: IAutoMovieVector3,
      dorsal: number,
    ): IClimbStairsRockerRocked => {
      const reached: number = rise(hip, pitch, dorsal);
      if (reached === pitch) return { placement, flexion: 0 };
      return { placement: turned(reached), flexion: pitch - reached };
    };
  }
  return {
    prints: prints.map(
      ({ print }: IClimbStairsPrintsEntry): ClimbStairsRocker =>
        prepareAt(print.placement),
    ),
    swinging: prepareAt,
  };
}

/*
 * One stair foot's rockers.
 */
export interface IClimbStairsRockerFoot {
  /*
   * The rocker on each print, in the prints' order.
   */
  prints: readonly ClimbStairsRocker[];

  /*
   * The rocker at a swinging placement.
   */
  swinging: (
    placement: IAutoMovieMotionHumanFoot.IPlacement,
  ) => ClimbStairsRocker;
}

/*
 * A rocker with a fixed ankle orbit read at its current hip and bearing load.
 */
export type ClimbStairsRocker = (
  hip: IAutoMovieVector3,
  dorsal: number,
) => IClimbStairsRockerRocked;

/*
 * One stair foot's placed rotation and toe flexion relative to its asked sole.
 */
export interface IClimbStairsRockerRocked {
  /*
   * Ankle and sole orientation in world coordinates.
   */
  placement: IAutoMovieMotionHumanFoot.IPlacement;

  /*
   * Toe flexion replacing the heel rocker's pitch change, degrees.
   */
  flexion: number;
}
