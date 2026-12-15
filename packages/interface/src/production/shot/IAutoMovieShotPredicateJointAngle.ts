import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieScalarPredicate } from "../scene/IAutoMovieScalarPredicate";

/** The `kind: "joint-angle"` variant of `IAutoMovieShotPredicate`. */
export interface IAutoMovieShotPredicateJointAngle extends IAutoMovieScalarPredicate {
  /** Sample one articulated joint angle in degrees. */
  kind: "joint-angle";

  /** Performed scene-node id. */
  actor: string;

  /** Normalized humanoid bone. */
  bone: AutoMovieHumanoidBone;

  /** Semantic pose axis. */
  axis: "flexion" | "abduction" | "twist";
}
