import { HUMAN_F1_TRUNK_LENGTH_NECK } from "../trunk/f1-trunk-length/HUMAN_F1_TRUNK_LENGTH_NECK";
import type { IHumanMouthConstructionParams } from "./mouth-construction/IHumanMouthConstructionParams";

/**
 * Specimen parameter preset for F1's mouth.
 *
 * Basis and provisional status:
 * - `sex` reads F1 as feminine: F1 carries breasts, and its nasal prior is
 *   the female one (`AutoMovieHumanF1FacePriors.ALAR_WALL_FEMALE_MM`).
 * - `mentonStationMm` is F1's neck front, where the trunk's front leaves the
 *   throat for the chin (`AutoMovieHumanF1TrunkLength.NECK`).
 * - The valley's 16 places, its 6 mm search, the sac's 0.25 mm step, its 0.8
 *   shoulder (a cavity squarer than an ellipse, as MetaHuman Ada's lining is
 *   seen in section behind the vestibule), its 2 mm dome clearance, dome
 *   shares and 2 mm arch step (under a third of a premolar's width), the
 *   port's 32 rails, 64 columns and 6 rows, and the parts' 0.5 mm step and
 *   0.05 mm chord are `Own` sampling choices, checked on F1 by the realized
 *   fissure's watertight rim and folds.
 * - The port's collar rings at 0.25, 0.5 and 0.8 mm are `Own` sampling
 *   choices: F1's lip skin turns about 20 degrees over the first 0.5 mm out
 *   of the rim, and with these rings the rim's shading reads smooth along the
 *   whole fissure where the trimmed grid left a sawtooth.
 */
export const HUMAN_F1_MOUTH_PARAMS: IHumanMouthConstructionParams = {
  sex: 1,
  mentonStationMm: HUMAN_F1_TRUNK_LENGTH_NECK.front,
  contactSamples: 16,
  valleyReachMm: 6,
  sac: {
    stepMm: 0.25,
    shoulder: 0.8,
    domeClearanceMm: 2,
    domeShares: [1, 0.7, 0.5, 0.35, 0.25, 0.16, 0.1, 0.06, 0.03, 0.012],
    archStepMm: 2,
    order: 32,
    samples: 128,
  },
  port: { rails: 32, columns: 64, rows: 6, collarMm: [0.25, 0.5, 0.8] },
  partStepMm: 0.5,
  partChordMm: 0.05,
};
