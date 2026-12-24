import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";

/** The build of a cello bow. All of it is authored: none was measured. */
export const CELLO_BOW_BUILD: AutoMovieArchetypeCello.IBowBuild = {
  screw: { length: 0.25, turn: 360 },
  taper: 0.72,
  winding: { thick: 1.16, length: 1.5 },
  hair: { thick: 0.2, wide: 0.9 },
  head: 1.2,
  stickColor: "#4a1f0c",
  screwColor: "#b9bcc2",
  windingColor: "#2b2b2e",
  hairColor: "#e8e4d6",
  frogColor: "#17110d",
  tipColor: "#e9e9ec",
  screwRadius: 0.45,
  windingBore: 0.96,
  frogWidth: 1.2,
  bevel: 0.12,
  tipOver: 0.3,
};
