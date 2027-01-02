import type { AutoMovieArchetypeSqueezeTube } from "../../../../templates/props/AutoMovieArchetypeSqueezeTube";

export const SQUEEZE_TUBE_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeSqueezeTube.IParams, "mass" | "capLength" | "capDiameter" | "capTravel">
> = {
  mass: 0.068,
  capLength: 0.015,
  capDiameter: 0.012,
  capTravel: 720,
};
