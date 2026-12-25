import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";

/** One desk tool of each kind. The sizes are estimates that an author can state over. */
export const DESK_TOOLS_REFERENCE: AutoMovieArchetypeDeskTools.IReference = {
  stapler: {
    length: 0.17,
    width: 0.045,
    baseHeight: 0.018,
    armHeight: 0.022,
    throatHeight: 0.012,
    mass: 0.25,
  },
  rubberStamp: {
    faceWidth: 0.05,
    faceDepth: 0.025,
    baseHeight: 0.02,
    handleHeight: 0.05,
    handleDiameter: 0.022,
    mass: 0.08,
  },
  inkPad: {
    width: 0.11,
    depth: 0.075,
    trayHeight: 0.012,
    padThickness: 0.004,
    lidHeight: 0.008,
    inset: 0.008,
    mass: 0.1,
  },
  fileFolder: {
    width: 0.23,
    depth: 0.31,
    coverThickness: 0.001,
    spineHeight: 0.02,
    tabWidth: 0.015,
    tabLength: 0.08,
    mass: 0.09,
  },
};
