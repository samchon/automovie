import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
} from "@automovie/interface";

export const EARS: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>> = {
  left: "earLeft",
  right: "earRight",
};
