import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";

/**
 * The form of the wooden body, neck, bridge, strings and pegs of a violin or a
 * cello whose author states none. All of it is authored: none was measured.
 */
export const BOWED_FORM: AutoMovieArchetypeCello.IBowedForm = {
  backColor: "#8a3d12",
  ribColor: "#74310d",
  bellyColor: "#a34e1a",
  boardColor: "#17110d",
  bridgeColor: "#d8b98a",
  stringColor: "#d8dbe0",
  ribs: [0.97, 0.94],
  sectionChamfer: 0.4,
  boardRise: 0.1,
  nutRise: 0.05,
  nutLength: 0.15,
  heelFoot: [0.98, 0.6, 0.1],
  heelMiddle: [0.06, 0.4, 0.25],
  heelTop: 0.22,
  neckAtNut: 0.9,
  pegboxTip: [0.64, 0.5],
  scrollBeyond: 0.35,
  scrollSize: [0.5, 0.7],
  scrollEyes: [0.22, 1],
  bridgeChamfer: 0.15,
  soundHoleCorner: 0.45,
  tailGut: 1.5,
  tailGutTuck: 0.01,
  tailGutBend: [0.005, 1.05],
  tailGutEnd: 0.012,
  stringEnd: 0.26,
  pegRadius: 0.08,
  pegReach: [0.6, 1.2],
  pegHead: [0.5, 0.45, 0.16],
  pegHeadBevel: 0.035,
  pegHeadAt: 1.4,
};
