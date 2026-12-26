import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSolidCylinder,
} from "@automovie/interface";

/** Synthesized rolling tread cylinder and site orientation aligned with a wheel's spin axis. */
export interface IRollingTread {
  /** Tread cylinder aligned with the wheel's spin axis, matching the solids' axial width. */
  readonly solid: IAutoMovieRigSolidCylinder;

  /** Rotation mapping local `+X` (the site's roll axis) onto the wheel's spin axis. */
  readonly siteRotation: IAutoMovieQuaternion;
}
