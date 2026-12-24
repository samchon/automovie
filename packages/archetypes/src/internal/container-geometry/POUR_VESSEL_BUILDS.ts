import type { AutoMovieArchetypePourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";

/**
 * The build of each serving vessel. The makers state outside sizes and masses
 * and none of these, so all of them are authored.
 */
export const POUR_VESSEL_BUILDS: AutoMovieArchetypePourVessel.IBuilds = {
  cup: {
    wall: 0.0045,
    floor: 0.005,
    base: 0.9,
    bar: 0.004,
    loop: 0.034,
    opening: 0.026,
    spout: { reach: 0, shoulder: 0.45 },
    color: "#ece2c9",
  },
  pitcher: {
    wall: 0.006,
    floor: 0.009,
    base: 0.9,
    bar: 0.006,
    loop: 0.066,
    opening: 0.03,
    spout: { reach: 0.32, shoulder: 0.45 },
    color: "#7ca396",
  },
};
