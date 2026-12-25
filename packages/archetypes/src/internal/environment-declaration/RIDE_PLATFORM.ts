import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";

/** Estimated gap and the finish of the platforms whose author states none. */
export const RIDE_PLATFORM: Readonly<
  Required<Pick<AutoMovieArchetypeEnvironmentRide.IPlatform, "gap" | "finish">>
> = {
  gap: 0,
  finish: { color: "#b9b4a9", metallic: 0, roughness: 0.8 },
};
