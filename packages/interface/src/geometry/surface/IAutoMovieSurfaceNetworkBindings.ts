import type { IAutoMovieSweepBinding } from "../sweep/IAutoMovieSweepBinding";

/**
 * Bones, each the id of any joint, assigned by name for posing or compiling a
 * surface network.
 *
 * Omitted tables or entries leave geometry at rest. Sweep-attached nodes
 * already follow their sweep; free nodes, curve controls and ring pins use the
 * separate rigid assignments. poseSurfaceNetwork and
 * rigSurfaceNetwork reject unknown component names and missing
 * required bones. Rig compilation retains prepared bindings; keep source
 * declarations stable for its lifetime. These are bone names, not resolved
 * buffer slots.
 */
export interface IAutoMovieSurfaceNetworkBindings {
  /** Existing sweep names to spine/station bone assignments. */
  sweeps?: Record<string, IAutoMovieSweepBinding>;

  /** Existing free point-node names to rigid-motion bones. */
  nodes?: Record<string, string>;

  /**
   * Existing curve names to bones carrying through points, normals and
   * directions.
   */
  curves?: Record<string, string>;

  /** Existing ring names to bones carrying pinned positions. */
  rings?: Record<string, string>;
}
