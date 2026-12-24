import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieSweepBinding } from "../sweep/IAutoMovieSweepBinding";

/**
 * Name-based bone assignments for posing or compiling a surface network.
 *
 * Omitted tables or entries leave geometry at rest. Sweep-attached nodes
 * already follow their sweep; free nodes, curve controls and ring pins use the
 * separate rigid assignments. poseSurfaceNetwork and
 * rigSurfaceNetwork reject unknown component names and missing
 * required bones. Rig compilation retains prepared bindings; keep source
 * declarations stable for its lifetime. These are bone names, not resolved
 * buffer slots.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieSurfaceNetworkBindings {
  /** Existing sweep names to spine/station bone assignments. */
  sweeps?: Record<string, IAutoMovieSweepBinding>;

  /** Existing free point-node names to rigid-motion bones. */
  nodes?: Record<string, AutoMovieHumanoidBone>;

  /**
   * Existing curve names to bones carrying through points, normals and
   * directions.
   */
  curves?: Record<string, AutoMovieHumanoidBone>;

  /** Existing ring names to bones carrying pinned positions. */
  rings?: Record<string, AutoMovieHumanoidBone>;
}
