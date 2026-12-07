import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A site read either as a fixed local transform or through its own reader. */
export type ISite =
  | {
      /** Absent for a fixed site. */
      read?: undefined;

      /** The site's position in the prop's frame. */
      translation: IAutoMovieVector3;

      /** The site's rotation in the prop's frame. */
      turn: IAutoMovieQuaternion;
    }
  | {
      /** The site's own world frame reader. */
      read: (t: number) => IAutoMovieRigidTransform;

      translation?: undefined;

      turn?: undefined;
    };
