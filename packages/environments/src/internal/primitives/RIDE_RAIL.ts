import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";

/** Authored drawing and finish of the rails whose author states none. */
export const RIDE_RAIL: Readonly<
  Required<Pick<AutoMovieEnvironmentTrack.IRail, "segments" | "finish">>
> = {
  segments: 32,
  finish: {
    color: "#696f7d",
    metallic: 0.55,
    roughness: 0.52,
    material: "steel",
  },
};
