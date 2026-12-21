import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Resolved orthonormal display/world basis for a 0-, 1-, or 2-DOF constrained joint. */
export interface IPlaybackJointManifold {
  /** Number of free clinical rotation axes (0 = fixed, 1 = hinge, 2 = universal/condyloid). */
  readonly dof: 0 | 1 | 2;

  /** First free rotation axis (unit), or arbitrary orthonormal axis for 0-DOF. */
  readonly ux: number;
  readonly uy: number;
  readonly uz: number;

  /** Second free rotation axis (unit, orthogonal to `u`), or orthonormal completion. */
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;

  /** Third right-handed orthonormal axis `u × v` (the locked axis for 2-DOF). */
  readonly wx: number;
  readonly wy: number;
  readonly wz: number;

  /** Optional non-identity rest rotation in the playback coordinate frame. */
  readonly rest?: IAutoMovieQuaternion;

  /** Conjugate of `rest` when `rest` is present. */
  readonly undoRest?: IAutoMovieQuaternion;
}
