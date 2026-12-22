import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";

/** One authored layout for each window covering kind, without a measured product. */
export const WINDOW_COVERING_REFERENCE: Readonly<{
  curtain: Readonly<
    Record<AutoMovieArchetypeWindowCovering.CurtainDimension | "mass", number>
  >;
  blinds: Readonly<
    Record<AutoMovieArchetypeWindowCovering.BlindsDimension | "mass", number>
  >;
}> = {
  curtain: {
    width: 2,
    drop: 1.8,
    mountHeight: 2.2,
    panelWidth: 0.7,
    panelThickness: 0.004,
    rodDiameter: 0.025,
    drawTravel: 0.3,
    wandLength: 0.8,
    wandDiameter: 0.012,
    mass: 2,
  },
  blinds: {
    width: 1.2,
    drop: 1.4,
    mountHeight: 2.2,
    headHeight: 0.04,
    headDepth: 0.05,
    slatPitch: 0.05,
    slatDepth: 0.05,
    slatThickness: 0.001,
    bottomHeight: 0.03,
    tiltTravel: 75,
    wandLength: 0.9,
    wandDiameter: 0.01,
    cordLength: 1,
    cordDiameter: 0.004,
    mass: 1.8,
  },
};
