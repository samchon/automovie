import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";

/** The frame in which the clinical angles of a joint count from zero. */
export interface IClinicalFrame {
  /** Its turn in the parent. */
  readonly rotation: IAutoMovieQuaternion;

  /** Turn of the child at rest from this frame. */
  readonly bound: IAutoMovieQuaternion;

  /** The axes that move, from the parent to the child. */
  readonly order: readonly ClinicalAxis[];

  /** Unit direction in this frame about which the clinical value of an axis that moves rises. */
  readonly directionOf: (name: ClinicalAxis) => IAutoMovieVector3;

  /** Clinical angle at rest, degrees. */
  readonly restOf: (name: ClinicalAxis) => number;
}
