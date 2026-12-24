import type { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";

/** The authored colour of each kind's panel, as `#rrggbb`. */
export const SCENIC_STANDARD_COLORS: Readonly<
  Record<AutoMovieArchetypeScenicStandard.Kind, { readonly panel: string }>
> = {
  banner: { panel: "#885149" },
  roundel: { panel: "#a77649" },
};
