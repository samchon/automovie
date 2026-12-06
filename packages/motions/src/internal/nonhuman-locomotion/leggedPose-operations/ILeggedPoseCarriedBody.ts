import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** The world frames of the links a carriage reads (`carriedLinks`). */
export interface ILeggedPoseCarriedBody<Link extends string> {
  links: Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>>;

  /**
   * Whether the height cap lowered these frames by a world translation after
   * their read. A translated frame approximates the recomposed one, so only an
   * untranslated frame is exact enough to place a spherical tip from.
   */
  translated: boolean;
}
