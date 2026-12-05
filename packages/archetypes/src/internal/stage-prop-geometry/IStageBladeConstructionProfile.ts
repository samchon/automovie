/*
 * Shared display measurements and guard geometry.
 */
/**
 * Model-space locations and sizes for a form’s additional geometry.
 */
export interface IStageBladeConstructionProfile {
  /**
   * The total display length, in metres.
   */
  length: number;
  /**
   * The guard’s position along the handle from the origin in metres.
   */
  gripLength: number;
  /**
   * The guard’s outer radius in metres.
   */
  guardRadius: number;
  /**
   * The guard’s depth in metres along +Y.
   */
  guardDepth: number;
  /**
   * The radius of the visible shaft in metres.
   */
  shaftRadius: number;
}
