import type { AutoMovieArchetypeLongTool } from "../../../models/props/tool/AutoMovieArchetypeLongTool";
import type { AutoMovieArchetypeRake } from "../../../models/props/tool/AutoMovieArchetypeRake";

const location = { file: "src/executable/cases/internal/OWN_LONG_TOOL_INPUTS.ts", line: 4, column: 33 };

/** Long tools of an author's own sizes throughout, metres, kilograms and degrees. */
export const OWN_LONG_TOOL_INPUTS = {
  broom: {
    kind: "broom", location, width: 0.45, length: 1.3, shaftDiameter: 0.03,
    upperGripHeight: 0.95, lowerGripHeight: 0.6, headHeight: 0.11,
    headDepth: 0.07, bristle: 0.07, mass: 0.9,
  },
  mop: {
    kind: "mop", location, width: 0.4, length: 1.2, shaftDiameter: 0.03,
    upperGripHeight: 0.9, lowerGripHeight: 0.5, headHeight: 0.04,
    headDepth: 0.1, swivel: 60, mass: 0.6,
  },
  shovel: {
    kind: "shovel", location, width: 0.3, length: 1.4, crossbar: 0.14,
    shaftDiameter: 0.04, bladeHeight: 0.35, gripHeight: 0.13, sheet: 0.003,
    dish: 0.04, step: 0.02, mass: 2.9,
  },
  fishingRod: {
    kind: "fishingRod", location, length: 3, shaftDiameter: 0.028,
    gripLength: 0.3, blankDiameter: 0.01, mass: 0.25,
    bend: {
      shortest: 0.7,
      longest: 0.4,
      form: [{ at: 0, bend: 1 }, { at: 0.5, bend: 0.4 }, { at: 1, bend: 0.1 }],
    },
  },
  forestAxe: {
    kind: "forestAxe", location, length: 0.8, edge: 0.11, headLength: 0.19,
    headThickness: 0.03, bitThickness: 0.002, pollInset: 0.03, headMass: 1.3, bow: 0.02,
    handleDensity: 750, mass: 2,
  },
  worm: {
    kind: "worm", location, length: 1.5, shaftDiameter: 0.034, ironLength: 0.2,
    socketLength: 0.12, socketDiameter: 0.036, neckDiameter: 0.016,
    coilDiameter: 0.065, branchDiameter: 0.011, ironMass: 0.55, mass: 1.3,
  },
  spongeRammer: {
    kind: "spongeRammer", location, length: 1.6, shaftDiameter: 0.034,
    rammerLength: 0.12, rammerDiameter: 0.07, neckDiameter: 0.055,
    spongeLength: 0.18, spongeDiameter: 0.05, loops: 0.012, woolMass: 0.3,
    mass: 1.6,
  },
  trailHandspike: {
    kind: "trailHandspike", location, length: 1.2, footLength: 0.2,
    lowerDiameter: 0.05, largestDiameter: 0.07, upperDiameter: 0.045,
    stopHeight: 0.18, stopReach: 0.01, mass: 2.9,
  },
  rake: {
    kind: "rake", location, length: 1.6, width: 0.5, headSize: 0.025,
    reach: 0.06, thickness: 0.006, handleDiameter: 0.03, tines: 20, mass: 1.1,
  },
  hoe: {
    kind: "hoe", location, length: 1.4, width: 0.16, headSize: 0.02,
    reach: 0.1, thickness: 0.004, bladeHeight: 0.14, handleDiameter: 0.032,
    mass: 1,
  },
} as const satisfies {
  [K in Exclude<AutoMovieArchetypeLongTool.Kind, "sling" | "atlatl">]: Extract<
    AutoMovieArchetypeLongTool.IParams,
    { kind: K }
  >;
} & Record<AutoMovieArchetypeRake.Kind, AutoMovieArchetypeRake.IParams>;
