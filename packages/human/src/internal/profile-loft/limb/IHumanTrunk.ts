import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNeck } from "./IHumanNeck";

/** The form of the trunk as it is laid on one person's joints. The head and the trunk both draw its neck. */
export interface IHumanTrunk {
  readonly form: IHumanLimbForm;
  /** Points between which the places of the form are counted, in millimetres. */
  readonly way: readonly AutoMovieVector3Tuple[];
  readonly neck: IHumanNeck;
  /** Its fitted skin. */
  readonly tube: IHumanLimbTube;
}
