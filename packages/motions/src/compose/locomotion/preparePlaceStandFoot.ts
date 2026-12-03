import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import type { IHumanStandFoot } from "./IHumanStandFoot";
import type { IStandFootPlacement } from "./IStandFootPlacement";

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
      return (): IStandFootPlacement => ({
        ...foot.placement,
        toes: 0,
        contact: foot.contact,
      });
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
