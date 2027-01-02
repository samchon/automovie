import type { AutoMovieArchetypeStageSling } from "../../../../templates/props/AutoMovieArchetypeStageSling";

export const STAGE_SLING_REFERENCE: Readonly<Pick<AutoMovieArchetypeStageSling.IParams, "loop" | "knot" | "mass">> = {
  loop: 0.025,
  knot: 0.015,
  mass: 0.075,
};
