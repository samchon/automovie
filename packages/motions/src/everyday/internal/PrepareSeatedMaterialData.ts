import type { AutoMovieHumanoidBone } from "@automovie/interface";

export namespace PrepareSeatedMaterialData {
  /*
   * Pelvis and both proximal legs are the regions on the sitting face.
   */
  export const SEATED: readonly AutoMovieHumanoidBone[] = [
    "hips",
    "leftUpperLeg",
    "rightUpperLeg",
  ];
}
