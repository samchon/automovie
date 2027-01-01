import type { AutoMovieArchetypeAxillaryCrutch } from "../../../../templates/props/AutoMovieArchetypeAxillaryCrutch";

export const AXILLARY_CRUTCH_REFERENCE: Readonly<
  Pick<
    AutoMovieArchetypeAxillaryCrutch.IParams,
    | "diameter"
    | "mass"
    | "gripLength"
    | "gripHeight"
    | "splitHeight"
    | "railHeight"
    | "padWidth"
    | "padHeight"
    | "padDepth"
  >
> = {
  diameter: 0.022,
  mass: 1,
  gripLength: 0.115,
  gripHeight: 0.81,
  splitHeight: 0.42,
  railHeight: 0.55,
  padWidth: 0.18,
  padDepth: 0.06,
  padHeight: 0.04,
};
