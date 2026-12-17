
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import { HUMAN_F1_ROOT_CONTROLS } from "../../root-attachment/f1-root-controls/HUMAN_F1_ROOT_CONTROLS";

/** f1's root controls, shared with internal native-body consumers. */
export const AutoMovieHumanF1RootControls: IAutoMovieHumanF1.IRootControls =
  HUMAN_F1_ROOT_CONTROLS;
