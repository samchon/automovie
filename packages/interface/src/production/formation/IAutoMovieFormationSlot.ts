import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** One deterministic formation member materialized from compact design. */
export interface IAutoMovieFormationSlot {
  /** Zero-based deterministic slot index. */
  slot: number;

  /** Compiler-owned scene-node id. */
  node: string;

  /** Named hero actor at this slot, or null. */
  actor: string | null;

  /** Id of the model group this member draws. */
  model: string;

  /** Compiler-derived world position in meters. */
  position: IAutoMovieVector3;

  /** Compiler-derived world-space heading in degrees. */
  facingDeg: number;

  /** World-space unit rotation of its heading and its lean with the ground. */
  rotation: IAutoMovieQuaternion;

  /** Stable normalized phase used by bounded instance motion. */
  motionPhase: number;
}
