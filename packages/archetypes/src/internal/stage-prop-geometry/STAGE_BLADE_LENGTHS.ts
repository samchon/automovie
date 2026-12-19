import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";

/** Each silhouette's own display length in metres. */
export const STAGE_BLADE_LENGTHS: Readonly<
  Record<AutoMovieArchetypeStageBladeProp.Kind, number>
> = {
  foil: 0.95,
  epee: 1.02,
  sabre: 0.96,
  shinai: 1.16,
  longsword: 1.16,
};
