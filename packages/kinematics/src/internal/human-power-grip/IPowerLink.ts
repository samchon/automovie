import type {
  IAutoMovieBone,
  IAutoMoviePhysicalShapeCapsule,
} from "@automovie/interface";

import type { IClamp } from "../joint-rom/IClamp";

export interface IPowerLink {
  readonly record: IAutoMovieBone;
  readonly capsule: IAutoMoviePhysicalShapeCapsule;
  readonly maximum: number;
  readonly clamp: IClamp;
}
