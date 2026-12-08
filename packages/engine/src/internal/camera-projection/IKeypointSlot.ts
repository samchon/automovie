import type { AutoMovieHumanoidBone } from "@automovie/interface";

export interface IKeypointSlot {
  readonly bone: AutoMovieHumanoidBone;
  readonly slot: number;
  readonly original: number | undefined;
}
