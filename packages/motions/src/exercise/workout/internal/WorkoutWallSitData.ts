import type { AutoMovieHumanoidBone } from "@automovie/interface";

export namespace WorkoutWallSitData {
  /*
   * The torso bones whose exterior can carry wall reaction.
   */
  export const TORSO: readonly AutoMovieHumanoidBone[] = [
    "hips",
    "spine",
    "chest",
  ];
}
