import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieMotionCloth } from "../../../primitives/entity/prop/AutoMovieMotionCloth";
import type { IClothCapsuleAttitude } from "../IClothCapsuleAttitude";

/** Entry geometry in world axes with the root position as its origin. */
export interface IRotationSetup {
  readonly option: AutoMovieMotionCloth.IFixedAxisRotation;
  readonly dt: number;
  readonly times: readonly number[];
  readonly initial: IClothCapsuleAttitude;
  readonly midpoint: IAutoMovieVector3;
  readonly center: IAutoMovieVector3 | null;
  readonly clearPlayback: boolean;
}
