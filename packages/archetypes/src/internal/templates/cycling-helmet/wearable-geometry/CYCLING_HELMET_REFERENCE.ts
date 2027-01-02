import type { AutoMovieArchetypeCyclingHelmet } from "../../../../templates/props/AutoMovieArchetypeCyclingHelmet";

export const CYCLING_HELMET_REFERENCE: Readonly<
  Pick<
    AutoMovieArchetypeCyclingHelmet.IParams,
    "width" | "height" | "depth" | "mass" | "thickness" | "holdShare"
  >
> = {
  width: 0.21,
  height: 0.15,
  depth: 0.27,
  mass: 0.26,
  thickness: 0.02,
  holdShare: 0.6,
};
