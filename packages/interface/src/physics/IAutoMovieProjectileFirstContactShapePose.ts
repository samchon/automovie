import type { IAutoMovieProjectileFirstContactCertifiedShapePose } from "./IAutoMovieProjectileFirstContactCertifiedShapePose";
import type { IAutoMovieProjectileFirstContactSampledShapePose } from "./IAutoMovieProjectileFirstContactSampledShapePose";
import type { IAutoMovieProjectileFirstContactStaticShapePose } from "./IAutoMovieProjectileFirstContactStaticShapePose";

/**
 * A placed shape's parent pose source, selected by `type`. Only a certified
 * source can prove a departure from initial contact.
 */
export type IAutoMovieProjectileFirstContactShapePose =
  | IAutoMovieProjectileFirstContactStaticShapePose
  | IAutoMovieProjectileFirstContactSampledShapePose
  | IAutoMovieProjectileFirstContactCertifiedShapePose;
