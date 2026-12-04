import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A joint with its clinical convention and frame row bound. */
export interface IPreparedRigJoint {
  /**
   * The bone's row, -1 for a bone the rig does not reach.
   */
  readonly row: number;

  /**
   * The check of its clinical coordinates against its affine frames.
   */
  readonly check: (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => void;

  /**
   * The articulation of its clinical coordinates.
   */
  readonly admit: (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => IAutoMovieQuaternion;

  /**
   * The write of its articulation among each row's.
   */
  readonly write: (
    rows: Float64Array,
    articulation: IAutoMovieQuaternion,
  ) => void;
}
