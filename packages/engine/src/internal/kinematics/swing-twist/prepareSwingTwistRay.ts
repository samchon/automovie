import type {
  IAutoMovieSwingTwistBasis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import type { IOnRay } from "./IOnRay";
import { prepareDirectionOnRay } from "./prepareDirectionOnRay";

export function prepareSwingTwistRay(
  basis: IAutoMovieSwingTwistBasis.IBasis,
): (azimuthDegrees: number) => (swing: number) => IAutoMovieVector3 {
  const onRay: IOnRay = prepareDirectionOnRay(basis);
  return (
    azimuthDegrees: number,
  ): ((swing: number) => IAutoMovieVector3) => {
    const angle: number = azimuthDegrees / RAD2DEG;
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    return (swing: number): IAutoMovieVector3 =>
      onRay(swing / RAD2DEG, cosine, sine);
  };
}
