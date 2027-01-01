import type { AutoMovieArchetypeLongCane } from "../../../../templates/props/AutoMovieArchetypeLongCane";

export const LONG_CANE_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeLongCane.IParams, "length" | "diameter" | "mass" | "gripLength" | "gripDiameter">
> = {
  length: 1.22,
  diameter: 0.013,
  mass: 0.2,
  gripLength: 0.2,
  gripDiameter: 0.019,
};
