import { HUMAN_F1_ARM } from "../../arm/f1-arm/HUMAN_F1_ARM";
import { HUMAN_F1_HAND } from "../../hand/f1-hand/HUMAN_F1_HAND";
import { HUMAN_F1_AURICLE_PARAMS } from "../../head/HUMAN_F1_AURICLE_PARAMS";
import { HUMAN_F1_NOSE } from "../../head/HUMAN_F1_NOSE";
import { HUMAN_F1_NOSTRIL } from "../../head/HUMAN_F1_NOSTRIL";
import { HUMAN_F1_LEG } from "../../leg/f1-leg/HUMAN_F1_LEG";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "../f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import type { IHumanAssemblySource } from "../placement/IHumanAssemblySource";
import { createHumanNasalFamily } from "../placement/createHumanNasalFamily";
import { AutoMovieHumanF1Breast } from "./AutoMovieHumanF1Breast";
import { AutoMovieHumanF1RootControls } from "./AutoMovieHumanF1RootControls";
import { AutoMovieHumanF1RootRails } from "./AutoMovieHumanF1RootRails";
import { AutoMovieHumanF1Trunk } from "./AutoMovieHumanF1Trunk";
import { HUMAN_F1_ARM_ROOT } from "./HUMAN_F1_ARM_ROOT";
import { HUMAN_F1_CONSTRUCTION_PARAMS } from "./HUMAN_F1_CONSTRUCTION_PARAMS";
import { HUMAN_F1_DIGITS } from "./HUMAN_F1_DIGITS";
import { HUMAN_F1_PLACING_TABLE } from "./HUMAN_F1_PLACING_TABLE";

/**
 * Own / ESTIMATE. These measured families and attachment rails describe
 * one specimen. The arm is supplied before adding the buried section.
 */
export const HUMAN_F1_ASSEMBLY_SOURCE: IHumanAssemblySource<typeof HUMAN_F1_AURICLE_PARAMS> = {
  reference: {
    table: HUMAN_F1_PLACING_TABLE,
    reference: HUMAN_F1_PLACEMENT_REFERENCE,
    body: {
      trunk: AutoMovieHumanF1Trunk,
      arm: HUMAN_F1_ARM,
      hand: HUMAN_F1_HAND,
      leg: HUMAN_F1_LEG,
      ear: HUMAN_F1_AURICLE_PARAMS,
      nose: createHumanNasalFamily(
        HUMAN_F1_NOSE,
        HUMAN_F1_PLACING_TABLE,
        HUMAN_F1_PLACEMENT_REFERENCE,
      ),
      breast: AutoMovieHumanF1Breast,
    },
    digits: HUMAN_F1_DIGITS,
    nostril: createHumanNasalFamily(
      HUMAN_F1_NOSTRIL,
      HUMAN_F1_PLACING_TABLE,
      HUMAN_F1_PLACEMENT_REFERENCE,
    ),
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
