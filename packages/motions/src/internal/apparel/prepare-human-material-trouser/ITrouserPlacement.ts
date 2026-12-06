import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A solid at one posture and the walls its projected box meets. */
export interface ITrouserPlacement {
  transform: IAutoMovieRigidTransform;
  walls: number[];
}
