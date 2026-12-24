import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieScalarPredicate } from "../scene/IAutoMovieScalarPredicate";

/**
 * The `kind: "joint-angle"` variant of `IAutoMovieShotPredicate`.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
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
