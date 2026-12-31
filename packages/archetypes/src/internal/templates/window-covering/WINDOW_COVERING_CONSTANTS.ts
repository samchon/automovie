import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../../templates/architecture/AutoMovieArchetypeWindowCovering";

const UNITS: Readonly<Record<AutoMovieArchetypeWindowCovering.Dimension, AutoMovieModelUnit>> = {
  width: "m",
  drop: "m",
  mountHeight: "m",
  wandLength: "m",
  wandDiameter: "m",
  wallGap: "m",
  panelWidth: "m",
  hemWidth: "m",
  hemThickness: "m",
  length: "m",
  thickness: "m",
  arealMass: "kg/m2",
  rodDiameter: "m",
  drawTravel: "m",
  headHeight: "m",
  headDepth: "m",
  slatCount: "",
  spacings: "",
  slatDepth: "m",
  slatThickness: "m",
  stackPitch: "m",
  bottomHeight: "m",
  tiltTravel: "degrees",
  cordLength: "m",
  cordDiameter: "m",
  tasselLength: "m",
  tasselDiameter: "m",
  mass: "kg",
};

const BANDS: Readonly<{
  curtain: Readonly<Partial<Record<AutoMovieArchetypeWindowCovering.CurtainDimension, IAutoMovieModelBand>>>;
  curtainPanel: Readonly<Partial<Record<AutoMovieArchetypeWindowCovering.CurtainPanelDimension, IAutoMovieModelBand>>>;
  blinds: Readonly<Partial<Record<AutoMovieArchetypeWindowCovering.BlindsDimension, IAutoMovieModelBand>>>;
}> = {
  curtain: {},
  curtainPanel: {},
  blinds: {},
};

const REFERENCE: Readonly<{
  curtain: Readonly<Record<AutoMovieArchetypeWindowCovering.CurtainDimension | "mass", number>>;
  curtainPanel: Readonly<Record<AutoMovieArchetypeWindowCovering.CurtainPanelDimension, number>>;
  blinds: Readonly<Record<AutoMovieArchetypeWindowCovering.BlindsDimension | "mass", number>>;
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

const COLORS: Readonly<{
  curtain: Readonly<Record<AutoMovieArchetypeWindowCovering.CurtainColored, string>>;
  curtainPanel: Readonly<Record<AutoMovieArchetypeWindowCovering.CurtainPanelColored, string>>;
  blinds: Readonly<Record<AutoMovieArchetypeWindowCovering.BlindsColored, string>>;
}> = {
  curtain: {
    rod: "#8a8f96",
    rings: "#c0c4ca",
    hems: "#a83a32",
    wand: "#e9edf2",
  },
  curtainPanel: { cloth: "#a83a32" },
  blinds: {
    slats: "#e9edf2",
    fittings: "#c0c4ca",
    handles: "#f4f6f8",
    cords: "#d6d3ca",
  },
};

const CURTAIN_BUILD: Readonly<{
  spacings: number;
  fittings: Readonly<AutoMovieArchetypeWindowCovering.ICurtainFittings>;
}> = {
  spacings: 10,
  fittings: { ring: 1, tube: 0.1, finial: 0.9, bracket: 0.35 },
};

const BLINDS_BUILD: Readonly<AutoMovieArchetypeWindowCovering.IBlindsBuild> = {
  ladder: 0.35,
  ladderCord: 0.5,
  fitting: 0.5,
  inset: 1,
  tassel: [
    { at: 0, width: 0.8 },
    { at: 0.15, width: 1 },
    { at: 0.5, width: 0.85 },
    { at: 1, width: 0.4 },
  ],
};

const KINDS: readonly AutoMovieArchetypeWindowCovering.Kind[] = ["curtain", "curtainPanel", "blinds"];

/** Single-export constants for curtain rod, cloth panel and venetian blind declarations. */
export const WINDOW_COVERING_CONSTANTS = {
  WINDOW_COVERING_UNITS: UNITS,
  WINDOW_COVERING_BANDS: BANDS,
  WINDOW_COVERING_REFERENCE: REFERENCE,
  WINDOW_COVERING_COLORS: COLORS,
  CURTAIN_BUILD,
  BLINDS_BUILD,
  WINDOW_COVERING_KINDS: KINDS,
  MOST_COPIES: 0xffff_ffff,
} as const;
