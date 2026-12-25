import type { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";
import type { IScenicStandardForm } from "./IScenicStandardForm";

/** What each silhouette of a carried standard is built of. */
export const SCENIC_STANDARD_FORMS: Readonly<
  Record<AutoMovieArchetypeScenicStandard.Kind, Readonly<IScenicStandardForm>>
> = {
  banner: { name: "scenic banner", crossbar: true },
  roundel: { name: "scenic roundel", crossbar: false },
};
