import type {
  IAutoMovieHumanArmFrame,
  IAutoMovieHumanArmHandControls,
} from "@automovie/interface";

import { humanArmHandControlsCreate } from "../../../internal/arm/arm-hand-controls/humanArmHandControlsCreate";

/** Anatomical hand-domain selection over a common original C2 scalar owner. */
export namespace AutoMovieHumanArmHandControls {
  /** Close only forearm/wrist/palm constraints before either original is published. */
  export function create(
    frame: IAutoMovieHumanArmFrame.IOutput,
  ): IAutoMovieHumanArmHandControls.IOutput {
    return humanArmHandControlsCreate(frame);
  }
}
