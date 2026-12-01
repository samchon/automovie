/** Carry the pelvis's travel, scaled by the legs' length. */
export interface IAutoMovieEngineMotionRetargetChainsPelvis {
  /** Selects the pelvis operation. */
  type: "pelvis";

  /** The source's pelvis bone. */
  source: string;

  /** The target's pelvis bone. */
  target: string;

  /** The horizontal scale; the legs' length ratio when absent. */
  horizontal?: number;

  /** The vertical scale; the legs' length ratio when absent. */
  vertical?: number;
}
