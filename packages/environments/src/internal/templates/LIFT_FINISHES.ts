import type { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";

/** Authored finish of a lift's shaft and landings where its author states none. */
export const LIFT_FINISHES: Readonly<
  Required<Pick<AutoMovieEnvironmentLayout.ILiftBuild, "shaft" | "landing">>
> = {
  shaft: { color: "#9aa1a8", metallic: 0, roughness: 0.8 },
  landing: { color: "#5d6166", metallic: 0, roughness: 0.8 },
};
