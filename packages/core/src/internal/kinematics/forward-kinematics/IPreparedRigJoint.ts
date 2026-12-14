import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A joint with its clinical convention and frame row bound. */
export interface IPreparedRigJoint {
  /**
   * The bone's row, -1 for a bone the rig does not reach.
   */
  readonly row: number;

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

  /**
   * Admit clinical coordinates directly into four contiguous scalars at `at`
   * in `rows` with zero intermediate quaternion allocations.
   */
  readonly admitInto: (
    rows: Float64Array,
    at: number,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => void;
}
