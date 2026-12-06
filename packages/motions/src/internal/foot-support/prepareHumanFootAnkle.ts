import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFootOffsetBody } from "./IHumanFootOffsetBody";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootRotation } from "./prepareHumanFootRotation";
import type { PrepareHumanFootAnklePivot } from "./PrepareHumanFootAnklePivot";

/**
 * Prepare the ankle of a foot pivoting about a sole point fixed in the world,
 * for a search that reads many pitches and keeps none of them.
 * Parameter body: The body owning the sole socket.
 * Parameter side: The foot.
 * Parameter pivot: Which socket stays fixed.
 * Returns: The stage of the socket's fixed world position, metres, and the
 * fixed foot heading, degrees about +Y. Its reader of pitch in degrees,
 * positive toes up, gives the ankle of `HumanFoot.preparePivot`'s placement at
 * that pitch with the toes flat and no roll, world metres.
 */
export function prepareHumanFootAnkle(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  pivot: PrepareHumanFootAnklePivot,
): (
  at: IAutoMovieVector3,
  heading: number,
) => (pitch: number) => IAutoMovieVector3 {
  const local: IAutoMovieVector3 = prepareHumanFootOffset(body, side, pivot)(0);
  return (at: IAutoMovieVector3, heading: number) => {
    // The foot's rotation at zero pitch (heading, no roll): the images of its
    // three axes are the columns every pitch's rotation is composed with.
    const level: IAutoMovieQuaternion = prepareHumanFootRotation(heading, 0)(0);
    const xs: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      level,
      {
        x: 1,
        y: 0,
        z: 0,
      },
    );
    const ys: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      level,
      {
        x: 0,
        y: 1,
        z: 0,
      },
    );
    const zs: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      level,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    return (pitch: number): IAutoMovieVector3 => {
      // The offset turned by minus the pitch about the foot's lateral axis.
      const turn: number = (-pitch * Math.PI) / 180;
      const cosine: number = Math.cos(turn);
      const sine: number = Math.sin(turn);
      const y: number = local.y * cosine - local.z * sine;
      const z: number = local.y * sine + local.z * cosine;
      return {
        x: at.x - (xs.x * local.x + ys.x * y + zs.x * z),
        y: at.y - (xs.y * local.x + ys.y * y + zs.y * z),
        z: at.z - (xs.z * local.x + ys.z * y + zs.z * z),
      };
    };
  };
}
