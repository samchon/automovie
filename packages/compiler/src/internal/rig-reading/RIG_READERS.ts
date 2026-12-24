import type { IAutoMovieDeclaration } from "@automovie/interface";

import type { IRigReader } from "./IRigReader";
import { readDressingRig } from "./readDressingRig";
import { readEnvironmentRig } from "./readEnvironmentRig";
import { readFigureRig } from "./readFigureRig";
import { readGarmentRig } from "./readGarmentRig";
import { readModelRig } from "./readModelRig";

/**
 * Which types of declaration give a rig, and how each is read. A new type is a row here.
 *
 * A declaration of a rig is none of them, since it is the rig itself.
 */
export const RIG_READERS: {
  readonly [Target in IAutoMovieDeclaration["type"]]?: IRigReader<Target>;
} = {
  model: readModelRig,
  "supplied-model": readModelRig,
  human: readFigureRig,
  skin: readFigureRig,
  dressing: readDressingRig,
  garment: readGarmentRig,
  environment: readEnvironmentRig,
};
