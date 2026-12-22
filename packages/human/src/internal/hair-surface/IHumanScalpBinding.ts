import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSkinPoint,
} from "@automovie/interface";

import type { IHumanScalpSample } from "./IHumanScalpSample";
import type { IHumanScalpSurface } from "./IHumanScalpSurface";

/** The sampled rest chart and its exact attachment to this generation. */
export interface IHumanScalpBinding extends IHumanScalpSurface {
  /** Pole of the ray fan in figure metres. */
  readonly origin: AutoMovieVector3Tuple;

  /** Polar angle of the hairline from +Y at an azimuth, radians. */
  readonly extent: (azimuth: number) => number;

  /** Contact and original body triangle for independent pose checks. */
  readonly sample: (azimuth: number, fraction: number) =>
    (IHumanScalpSample & { readonly contact: IAutoMovieHumanSkinPoint }) | null;
}
