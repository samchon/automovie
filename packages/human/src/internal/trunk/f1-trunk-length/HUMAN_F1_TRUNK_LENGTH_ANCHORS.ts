import type { AutoMovieHumanF1TrunkLength } from "../../../generation/AutoMovieHumanF1TrunkLength";

/**
 * The map's corners between the hip centres and suprasternale, in order up
 * the trunk. The data are ANSUR II women, 1,986 subjects, heights above
 * trochanterion regressed on the trochanterion-to-suprasternale length
 * (`docs/sources/ansur-ii-trunk-ratios.md`, "Landmark heights against the
 * trunk's length").
 */
export const HUMAN_F1_TRUNK_LENGTH_ANCHORS: readonly AutoMovieHumanF1TrunkLength.IAnchor[] = [
  { name: "iliocristale", share: 0.3105, slope: 0.4627 },
  { name: "tenth rib", share: 0.4355, slope: 0.5719 },
  { name: "chest point", share: 0.6737, slope: 0.7247 },
  { name: "axilla", share: 0.8128, slope: 0.8848 },
];
