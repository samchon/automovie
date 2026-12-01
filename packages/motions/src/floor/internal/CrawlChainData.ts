import type { AutoMovieHumanoidBone } from "@automovie/interface";

export namespace CrawlChainData {
  /*
   * Upright lengths and lateral places read by this chain's preparation, and
   * the trunk's segments the fold's thighs meet.
   */
  export const MEASURED: ReadonlySet<AutoMovieHumanoidBone> = new Set([
    "spine",
    "chest",
    "leftUpperArm",
    "rightUpperArm",
    "leftUpperLeg",
    "rightUpperLeg",
    "leftLowerLeg",
    "rightLowerLeg",
  ]);
}
