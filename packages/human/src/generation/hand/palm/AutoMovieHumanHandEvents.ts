import type {
  IAutoMovieHumanBranchEvent,
  IAutoMovieHumanHandForm,
} from "@automovie/interface";

import { humanHandEvents } from "../../../internal/hand/hand-events/humanHandEvents";

/**
 * Both hands' events: the form's for the left, reflected for the right.
 */
export namespace AutoMovieHumanHandEvents {
  /** Both hands' events: the form's for the left, reflected for the right. */
  export function events(
    form: IAutoMovieHumanHandForm | undefined = undefined,
  ): IAutoMovieHumanBranchEvent[] {
    return humanHandEvents(form);
  }
}
