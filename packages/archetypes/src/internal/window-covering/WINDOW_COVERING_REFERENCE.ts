import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";

/** One layout of each window covering kind. The sizes are estimates that an author can state over. */
export const WINDOW_COVERING_REFERENCE: Readonly<{
  curtain: Readonly<
    Record<AutoMovieArchetypeWindowCovering.CurtainDimension | "mass", number>
  >;
  curtainPanel: Readonly<
    Record<AutoMovieArchetypeWindowCovering.CurtainPanelDimension, number>
  >;
  blinds: Readonly<
    Record<AutoMovieArchetypeWindowCovering.BlindsDimension | "mass", number>
  >;
}> = {
  curtain: {
    width: 2,
    drop: 2,
    mountHeight: 2.2,
    wallGap: 0.11,
    panelWidth: 0.94,
    hemWidth: 0.04,
    hemThickness: 0.002,
    rodDiameter: 0.025,
    drawTravel: 0.62,
    wandLength: 0.9,
    wandDiameter: 0.01,
    mass: 2,
  },
  // As wide as the closed rings of the rod above stand apart.
  curtainPanel: { width: 0.9, length: 2, thickness: 0.001, arealMass: 0.25 },
  blinds: {
    width: 1.2,
    drop: 1.2,
    mountHeight: 2.2,
    headHeight: 0.04,
    headDepth: 0.055,
    slatCount: 25,
    slatDepth: 0.05,
    slatThickness: 0.003,
    stackPitch: 0.005,
    bottomHeight: 0.02,
    tiltTravel: 75,
    wandLength: 0.8,
    wandDiameter: 0.01,
    cordLength: 0.7,
    cordDiameter: 0.003,
    tasselLength: 0.04,
    tasselDiameter: 0.014,
    mass: 3,
  },
};
