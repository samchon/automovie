import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { STAND_DROP } from "./STAND_DROP";

/**
 * The root before the legs' reach: over the feet's midpoint, leaned, `STAND_DROP`
 * below the rest height.
 */
export function prepareStandRootLevel(
  body: IAutoMovieMotionHumanBody,
): (
  feet: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  yaw: number,
) => IAutoMovieVector3 {
  const l: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const r: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
  const middle: IAutoMovieVector3 = {
    x: (l.x + r.x) / 2,
    y: 0,
    z: (l.z + r.z) / 2,
  };
  const leaned: IAutoMovieVector3 = { x: 0, y: 0, z: body.upright.lean };
  const ankle: number = body.measure.ankleHeight;
  return (feet, yaw) => {
    const turned: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });
    const mid: IAutoMovieVector3 = turned(middle);
    const lean: IAutoMovieVector3 = turned(leaned);
    return {
      x: (feet.left.x + feet.right.x) / 2 - mid.x + lean.x,
      y: (feet.left.y + feet.right.y) / 2 - ankle - STAND_DROP,
      z: (feet.left.z + feet.right.z) / 2 - mid.z + lean.z,
    };
  };
}
