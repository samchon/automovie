import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlacedCarried } from "../../compose/internal/prepareHumanPlacedCarried";
import { prepareHumanPlacedCarryFrom } from "../../compose/internal/prepareHumanPlacedCarryFrom";
import { prepareHumanPlacedGrid } from "../../compose/internal/prepareHumanPlacedGrid";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * Prepare the two overhead places carried along the chest in a side stretch.
 * The admitted motion keeps its entry chest and source grid fixed through reach
 * and return. The ordinary reader observes its borrowed entry anew. The change
 * of frame follows Lynch and Park, Modern Robotics, §3.3.1.
 */
export function stretchOverheadPlace(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  prepared: boolean,
): (side: AutoMovieHumanSide) => Place {
  const carry:
    | ReturnType<typeof prepareHumanPlacedCarryFrom>
    | undefined = prepared
    ? prepareHumanPlacedCarryFrom(body, entry)
    : undefined;
  const carried:
    | ReturnType<typeof prepareHumanPlacedCarried>
    | undefined = prepared ? undefined : prepareHumanPlacedCarried(body, entry);
  const toward: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw: entry.yaw });
  return (side: AutoMovieHumanSide): Place => {
    /*
     * The overhead point in the standing body's grid.
     */
    const overhead: ReturnType<typeof prepareHumanPlacedGrid> =
      prepareHumanPlacedGrid(body, side, {
        height: "overhead",
        lateral: "inside",
        distance: "close",
      });
    /*
     * A second point one unit across toward the other hand.
     */
    function acrossFrom(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        point,
        toward({ x: side === "left" ? -1 : 1, y: 0, z: 0 }),
      );
    }
    const point: IAutoMovieVector3 = overhead(entry);
    const across: IAutoMovieVector3 = acrossFrom(point);
    if (carry === undefined)
      return (posture, _t) => {
        function ride(x: IAutoMovieVector3): IAutoMovieVector3 {
          return carried!(posture, x);
        }
        return {
          point: ride(point),
          facing: AutoMovieEngineVector3.subtract(ride(across), ride(point)),
        };
      };
    return (posture, _t) => {
      const ride: ReturnType<typeof carry> = carry(posture);
      const placed: IAutoMovieVector3 = ride(point);
      return {
        point: placed,
        facing: AutoMovieEngineVector3.subtract(ride(across), placed),
      };
    };
  };
}

/*
 * A placed arm reads its world point and facing from the current posture.
 */
type Place = IAutoMovieMotionHumanPlaced.IArm["place"];
