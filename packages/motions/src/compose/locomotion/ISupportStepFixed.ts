import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { type ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import { type ISupportTrajectoryTrajectory } from "./ISupportTrajectoryTrajectory";
import { type SupportContactForm } from "../../internal/support-contacts/SupportContactForm";
import { type SupportContactPlace } from "../../internal/support-contacts/SupportContactPlace";
import type { SupportFloorLaid } from "../../internal/support-contacts/SupportFloorLaid";
import type { SupportKeySolve } from "./SupportKeySolve";

/*
 * What every step of a support sequence shares.
 */
export interface ISupportStepFixed {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The plan's contact forms.
   */
  form: SupportContactForm;

  /*
   * The plan's key solver.
   */
  solve: SupportKeySolve;

  /*
   * The trajectory's level-heel goals of the contacts.
   */
  heels: (
    contacts: readonly ISupportContactPlaced[],
    place: SupportContactPlace,
  ) => IAutoMovieMotionHumanBodyFitTypes.ITarget[];

  /*
   * The floor places with a key's newly held contacts laid on it.
   */
  record: (
    laid: SupportFloorLaid,
    posture: IAutoMovieMotionHumanPosture,
    contacts: readonly ISupportContactPlaced[],
  ) => SupportFloorLaid;

  /*
   * The staged route, if any.
   */
  trajectory: ISupportTrajectoryTrajectory | undefined;
}
