import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBikeGuidePrint } from "./IHumanBikeGuidePrint";

/**
 * A planted foot at a second: flat, or rolled about its ball late in a stance
 * that ends.
 */
export function prepareHumanBikeGuideStance(
  print: IHumanBikeGuidePrint,
  ball: IAutoMovieVector3,
): (t: number) => IHumanBikeGuidePrint {
  if (print.lift === Infinity || print.lift === -Infinity)
    return (): IHumanBikeGuidePrint => print;
  const mid: number = (print.land + print.lift) / 2;
  const fixed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    print.ankle,
    AutoMovieEngineQuaternion.rotateVector(print.rotation, ball),
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const roll: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  return (t: number): IHumanBikeGuidePrint => {
    const u: number = share(
      Math.min(1, Math.max(0, (t - mid) / (print.lift - mid))),
    );
    if (u <= 0) return print;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      print.rotation,
      roll(ROCKER * u),
    );
    return {
      ...print,
      ankle: AutoMovieEngineVector3.subtract(
        fixed,
        AutoMovieEngineQuaternion.rotateVector(rotation, ball),
      ),
      rotation,
    };
  };
}

/**
 * Heel rise about the ball by lift-off, degrees: provisional, within the foot's
 * pitch at pre-swing in Perry's Gait Analysis.
 */
const ROCKER: number = 35;
