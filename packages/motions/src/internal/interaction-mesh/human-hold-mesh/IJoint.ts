import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** One key joint, identified by its role's index in the mesh. */
export interface IJoint {
  role: number;
  bone: AutoMovieHumanoidBone;
}
