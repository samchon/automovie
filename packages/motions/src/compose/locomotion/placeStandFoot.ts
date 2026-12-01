import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import type { IHumanStandFoot } from "./IHumanStandFoot";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/humanFootPivot";

/*
 * A stance foot at a ratio of its settling, 0 at the entry and 1 flat: its
 * ankle and rotation, its toes' flexion in degrees and its bearing offset.
 */
export function preparePlaceStandFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (foot: IHumanStandFoot) => (ratio: number) => IStandFootPlacement {
  return (foot: IHumanStandFoot) => {
    if (foot.type === "placed") {
      const placed: IStandFootPlacement = {
        ...foot.placement,
        toes: 0,
        contact: foot.contact,
      };
      return (): IStandFootPlacement => placed;
    }
    const place: ReturnType<typeof prepareHumanFootPivotPlacement> =
      prepareHumanFootPivotPlacement(body, side, {
        type: "socket",
        socket: foot.pivot.socket,
      });
    const offset: ReturnType<typeof prepareHumanFootOffset> =
      prepareHumanFootOffset(body, side, foot.pivot.socket);
    return (ratio: number): IStandFootPlacement => {
      const left: number = 1 - ratio;
      const toes: number = foot.toes * left;
      return {
        ...place(
          foot.pivot.point,
          foot.heading,
          foot.pitch * left,
          toes,
          foot.roll * left,
        ),
        toes,
        contact: offset(toes),
      };
    };
  };
}

/*
 * A stance foot's placement at one ratio.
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
