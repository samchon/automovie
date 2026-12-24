import type { AutoMovieArchetypeMoldedCrate } from "../../models/props/container/AutoMovieArchetypeMoldedCrate";

/**
 * The build of a molded crate. The crate's source gives its outside sizes and
 * its tare and none of these, so all of them are authored.
 */
export const MOLDED_CRATE_BUILD: AutoMovieArchetypeMoldedCrate.IBuild = {
  floor: 0.12,
  rail: 0.1,
  wall: 0.06,
  ribs: 6,
  sideRibs: 4,
  hold: { height: 0.04, sill: 0.015, fromEnd: 0.065, breadth: 0.1 },
  color: "#435b64",
};
