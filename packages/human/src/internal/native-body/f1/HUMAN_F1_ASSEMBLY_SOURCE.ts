import type { IHumanAssemblySource } from "../placement/IHumanAssemblySource";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "../f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import { HUMAN_F1_CONSTRUCTION_PARAMS } from "./HUMAN_F1_CONSTRUCTION_PARAMS";
import { HUMAN_F1_HAND } from "../../hand/f1-hand/HUMAN_F1_HAND";
import { HUMAN_F1_LEG } from "../../leg/f1-leg/HUMAN_F1_LEG";
import { AutoMovieHumanF1RootRails } from "./AutoMovieHumanF1RootRails";
import { HUMAN_F1_ARM } from "../../arm/f1-arm/HUMAN_F1_ARM";
import { HUMAN_F1_ARM_ROOT } from "./HUMAN_F1_ARM_ROOT";
import { AutoMovieHumanF1Auricle } from "./AutoMovieHumanF1Auricle";
import { AutoMovieHumanF1Breast } from "./AutoMovieHumanF1Breast";
import { AutoMovieHumanF1Nose } from "./AutoMovieHumanF1Nose";
import { AutoMovieHumanF1Nostril } from "./AutoMovieHumanF1Nostril";
import { AutoMovieHumanF1RootControls } from "./AutoMovieHumanF1RootControls";
import { AutoMovieHumanF1Trunk } from "./AutoMovieHumanF1Trunk";
import { HUMAN_F1_PLACING_TABLE } from "./HUMAN_F1_PLACING_TABLE";
import { HUMAN_F1_DIGITS } from "./HUMAN_F1_DIGITS";

/**
 * Own / ESTIMATE. These measured families and attachment rails describe
 * one specimen. The arm is supplied before adding the buried section.
 */
export const HUMAN_F1_ASSEMBLY_SOURCE: IHumanAssemblySource = {
  reference: {
    table: HUMAN_F1_PLACING_TABLE,
    reference: HUMAN_F1_PLACEMENT_REFERENCE,
    body: {
      trunk: AutoMovieHumanF1Trunk,
      arm: HUMAN_F1_ARM,
      hand: HUMAN_F1_HAND,
      leg: HUMAN_F1_LEG,
      ear: AutoMovieHumanF1Auricle,
      nose: AutoMovieHumanF1Nose,
      breast: AutoMovieHumanF1Breast,
    },
    digits: HUMAN_F1_DIGITS,
    nostril: AutoMovieHumanF1Nostril,
    roots: AutoMovieHumanF1RootControls,
    crotchProfile: HUMAN_F1_CONSTRUCTION_PARAMS.crotch.profile,
  },
  armRoot: HUMAN_F1_ARM_ROOT,
  armRailsMm: [
    AutoMovieHumanF1RootRails.forArm(1),
    AutoMovieHumanF1RootRails.forArm(-1),
  ],
  noseRailsMm: AutoMovieHumanF1RootRails.nose,
};
