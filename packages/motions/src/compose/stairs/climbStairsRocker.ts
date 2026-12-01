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

/*
 * Bind rigid stair rocker geometry to each material footprint.
 * Parameter body: The unchanged occupant and its sole sockets.
 * Parameter prints: Each foot's fixed placements at tread contacts.
 * Returns: A rocker at the current stance or swinging placement, hip and dorsal
 * limit.
 */
export function climbStairsRocker(
  body: IAutoMovieMotionHumanBody,
  prints: Readonly<Record<AutoMovieHumanSide, readonly IItemEntryItem[]>>,
): (
  side: AutoMovieHumanSide,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  hip: IAutoMovieVector3,
  dorsal: number,
) => IAutoMovieClimbStairsRocker {
  /*
   * Prepare the rigid forefoot and rocker geometry of one placement.
   */
  function prepare(
    side: AutoMovieHumanSide,
    placement: IAutoMovieMotionHumanFoot.IPlacement,
  ): AutoMovieClimbStairsRockerSource {
    const { heading, pitch }: IHumanFootHeadingPitch = humanFootHeadingPitch(
      placement.rotation,
    );
    const ball: IAutoMovieVector3 = prepareHumanFootPoint(
      body,
      side,
      "mtp",
    )(placement);
    const rise: (
      hip: IAutoMovieVector3,
      pitch: number,
      dorsalAt?: number,
    ) => number = prepareWalkLegHeelRise(
      body,
      side,
      ball,
      heading,
      WALK_LEG_ROCKER,
    );
    const turned: (
      pitch: number,
      contact?: IAutoMovieVector3,
    ) => IAutoMovieMotionHumanFoot.IPlacement = prepareHumanFootPivot(
      body,
      side,
      "mtp",
      ball,
      heading,
    );
    return (
      hip: IAutoMovieVector3,
      dorsal: number,
    ): IAutoMovieClimbStairsRocker => {
      const reached: number = rise(hip, pitch, dorsal);
      if (reached === pitch) return { placement, flexion: 0 };
      return { placement: turned(reached), flexion: pitch - reached };
    };
  }

  // Each print's rocker, in the prints' order.
  function rockers(
    side: AutoMovieHumanSide,
  ): AutoMovieClimbStairsRockerSource[] {
    return prints[side].map(
      ({ print }: IItemEntryItem): AutoMovieClimbStairsRockerSource =>
        prepare(side, print.placement),
    );
  }
  const sources: Record<
    AutoMovieHumanSide,
    readonly AutoMovieClimbStairsRockerSource[]
  > = { left: rockers("left"), right: rockers("right") };
  return (
    side: AutoMovieHumanSide,
    placement: IAutoMovieMotionHumanFoot.IPlacement,
    hip: IAutoMovieVector3,
    dorsal: number,
  ): IAutoMovieClimbStairsRocker =>
    (
      sources[side][
        prints[side].findIndex(
          ({ print }: IItemEntryItem): boolean => print.placement === placement,
        )
      ] ?? prepare(side, placement)
    )(hip, dorsal);
}

/*
 * One stair foot's placed rotation and toe flexion relative to its asked sole.
 */
interface IAutoMovieClimbStairsRocker {
  /*
   * Ankle and sole orientation in world coordinates.
   */
  placement: IAutoMovieMotionHumanFoot.IPlacement;

  /*
   * Toe flexion replacing the heel rocker's pitch change, degrees.
   */
  flexion: number;
}
/*
 * A rocker with a fixed ankle orbit read at its current hip and bearing load.
 */
type AutoMovieClimbStairsRockerSource = (
  hip: IAutoMovieVector3,
  dorsal: number,
) => IAutoMovieClimbStairsRocker;

interface IItemEntryItem {
  print: IPrintItemEntry;
}

interface IPrintItemEntry {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
}
