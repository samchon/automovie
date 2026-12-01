import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import type { IHumanStandFoot } from "./IHumanStandFoot";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";

/*
 * A stance foot at a share of its settling, 0 at the entry and 1 flat: its
 * ankle and rotation, its toes' flexion in degrees and its bearing offset.
 */
export function placeStandFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  foot: IHumanStandFoot,
  share: number,
): IStandFootPlacement {
  if (foot.type === "placed")
    return { ...foot.placement, toes: 0, contact: foot.contact };
  const left: number = 1 - share;
  const toes: number = foot.toes * left;
  return {
    ...humanFootPivot(
      body,
      side,
      { type: "socket", socket: foot.pivot.socket },
      foot.pivot.point,
      foot.heading,
      foot.pitch * left,
      toes,
      foot.roll * left,
    ),
    toes,
    contact: humanFootOffset(body, side, foot.pivot.socket, toes),
  };
}

/*
 * A stance foot's placement at one share.
 */
export interface IStandFootPlacement
  extends IAutoMovieMotionHumanFoot.IPlacement {
  /*
   * The toes' flexion, degrees.
   */
  toes: number;

  /*
   * The bearing offset in the foot's frame, metres.
   */
  contact: IAutoMovieVector3;
}
