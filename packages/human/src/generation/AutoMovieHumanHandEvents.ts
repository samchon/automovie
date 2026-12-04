import type {
  IAutoMovieHumanBranchEvent,
  IAutoMovieHumanHandForm,
} from "@automovie/interface";

import * as implementation from "../internal/hand/humanHandEvents";

/**
 * Both hands' events: the form's for the left, reflected for the right.
 */
export namespace AutoMovieHumanHandEvents {
  /** Both hands' events: the form's for the left, reflected for the right. */
  export function events(
    form: IAutoMovieHumanHandForm | undefined = undefined,
  ): IAutoMovieHumanBranchEvent[] {
    return implementation.events(form);
  }
}
