import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanoidRegion } from "../skeleton/AutoMovieHumanoidRegion";

/**
 * A force application site on a person: a humanoid surface region or a point in
 * a named bone's local frame, measured in metres.
 */
export type AutoMovieHumanForceSite =
  | AutoMovieHumanForceSite.IRegion
  | AutoMovieHumanForceSite.IBonePoint;

export namespace AutoMovieHumanForceSite {
  export type Input =
    | AutoMovieHumanForceSite
    | AutoMovieHumanoidRegion
    | ILegacyBonePoint;

  export interface IRegion {
    type: "region";
    region: AutoMovieHumanoidRegion;
    bone?: never;
    point?: never;
  }

  export interface IBonePoint {
    type: "bone";
    bone: AutoMovieHumanoidBone;
    point: IAutoMovieVector3;
    region?: never;
  }

  export interface ILegacyBonePoint {
    type?: never;
    bone: AutoMovieHumanoidBone;
    point: IAutoMovieVector3;
    region?: never;
  }
}
