import type {
  IAutoMovieSwingTwistBasis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import type { IOnRay } from "./IOnRay";
import { prepareDirectionOnRay } from "./prepareDirectionOnRay";

export function prepareSwingTwistDirection(
  basis: IAutoMovieSwingTwistBasis.IBasis,
): (swing: number, azimuthDegrees: number) => IAutoMovieVector3 {
  const onRay: IOnRay = prepareDirectionOnRay(basis);
  return (swing: number, azimuthDegrees: number): IAutoMovieVector3 => {
    const turn: number = azimuthDegrees / RAD2DEG;
    return onRay(swing / RAD2DEG, Math.cos(turn), Math.sin(turn));
  };
}
