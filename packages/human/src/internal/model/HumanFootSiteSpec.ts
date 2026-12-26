import type { AutoMovieHumanJointName } from "@automovie/interface";

/** Data-driven geometric rule for resolving a plantar or dorsal foot contact site. */
export interface HumanFootSiteSpec {
  readonly side: "left" | "right";
  readonly bone: AutoMovieHumanJointName;
  readonly kind: "instep" | "toe" | "heel" | "ball" | "sole";
  readonly joints: readonly AutoMovieHumanJointName[];
}
