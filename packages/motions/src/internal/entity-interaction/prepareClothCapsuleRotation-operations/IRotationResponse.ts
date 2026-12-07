import type { IAutoMovieSoftBodyObserver } from "@automovie/interface";

import type { IClothCapsuleAttitude } from "../IClothCapsuleAttitude";
import type { IClearRotation } from "./IClearRotation";

/** Prepared attitude advancement and reaction to the current boundary. */
export interface IRotationResponse {
  readonly clear: IClearRotation | undefined;
  advance(): IClothCapsuleAttitude;
  react: NonNullable<IAutoMovieSoftBodyObserver["capsuleSpatialImpulses"]>;
}
