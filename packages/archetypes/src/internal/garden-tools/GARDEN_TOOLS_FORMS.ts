import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";

const PLANT: AutoMovieArchetypeGardenTool.ISeedlingPlugForm = {
  whorls: [
    { up: 0.7, size: 1, count: 2, turn: 90 },
    { up: 0.95, size: 0.75, count: 2, turn: 0 },
  ],
  leaf: [
    { along: 0, across: 0.05 },
    { along: 0.2, across: 0.38 },
    { along: 0.42, across: 0.5 },
    { along: 0.72, across: 0.32 },
  ],
  leafRise: 0.5,
  leafThickness: 0.04,
  hold: 0.6,
};

const POT: AutoMovieArchetypeGardenTool.INurseryPotForm = { rim: 0.85 };

/** The proportions of each garden tool. They are estimates that an author can state over. */
export const GARDEN_TOOLS_FORMS: AutoMovieArchetypeGardenTool.IForms = {
  handTrowel: {
    handle: [
      { along: 0, size: 0.85 },
      { along: 0.15, size: 1 },
      { along: 1, size: 0.85 },
    ],
    scoop: [
      { along: 0, size: 1 },
      { along: 0.6, size: 1 },
      { along: 1, size: 0.35 },
    ],
    trough: [
      { across: -0.5, up: 1 },
      { across: -0.25, up: 0.25 },
      { across: 0, up: 0 },
      { across: 0.25, up: 0.25 },
      { across: 0.5, up: 1 },
    ],
    steelDensity: 11,
  },
  pruningShears: {
    grip: [
      { back: 1, size: 0.75, out: 0.95 },
      { back: 0.88, size: 1, out: 1.05 },
      { back: 0.45, size: 0.95, out: 1.18 },
      { back: 0.12, size: 1, out: 1.05 },
      { back: 0, size: 0.75, out: 1 },
    ],
    gripCut: 0.28,
    gripHold: 1.15,
    tang: 0.35,
    tangOuter: 0.3,
    tangInner: 0.6,
    edge: [
      { along: 0, across: -0.4 },
      { along: 0.15, across: -0.24 },
      { along: 0.35, across: -0.17 },
      { along: 0.6, across: -0.12 },
      { along: 0.82, across: -0.02 },
    ],
    tip: 0.18,
    spine: [
      { along: 0.85, across: 0.42 },
      { along: 0.62, across: 0.6 },
      { along: 0.35, across: 0.68 },
      { along: 0.12, across: 0.62 },
      { along: -0.06, across: 0.45 },
    ],
    hook: [
      { along: -0.06, across: -0.45 },
      { along: 0.12, across: -0.56 },
      { along: 0.35, across: -0.54 },
      { along: 0.62, across: -0.42 },
      { along: 0.85, across: -0.22 },
      { along: 0.97, across: 0.06 },
      { along: 0.8, across: 0.02 },
      { along: 0.6, across: -0.04 },
      { along: 0.4, across: -0.02 },
      { along: 0.2, across: 0.12 },
      { along: 0, across: 0.4 },
    ],
    throat: 0.35,
    bolt: 0.48,
    boltHead: 0.7,
    steelDensity: 6,
  },
  seedling: { ...POT, ...PLANT, potDensity: 0.8 },
  seedlingPlug: PLANT,
  nurseryPot: POT,
};
