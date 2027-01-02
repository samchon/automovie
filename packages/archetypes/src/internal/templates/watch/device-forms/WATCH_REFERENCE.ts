import type { AutoMovieArchetypeWatch } from "../../../../templates/props/AutoMovieArchetypeWatch";

export const WATCH_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeWatch.IFlat, "depth" | "thickness" | "strapWidth">
> = {
  depth: 0.22,
  thickness: 0.002,
  strapWidth: 0.018,
};
