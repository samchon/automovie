import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLeadAnimal,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareHumanAnimalLead } from "../internal/animal-leading/prepareHumanAnimalLead";

/** Handler motions that read an independently planned digital animal. */
export namespace AutoMovieMotionHumanAnimalLeading {
  /**
   * Close one hand on an animal's live lead site over an authored walk.
   *
   * The arm follows the material frame at each film second and releases on
   * the authored clock. The grip leaves the animal on its own motion plan.
   * The carrier keeps the actor's base and other arm.
   *
   * Events: `grip` (decisive) at the end of acquisition, `release` as the
   * hand starts returning, and the material grasp's closure and opening events.
   *
   * @param context The handler, staged moving animal, lead site and clock.
   * @returns The single-arm overlay and its non-carrying grip.
   * @throws {AutoMovieMotionHumanRefusal} For an invalid clock, missing
   *   moving lead handle, or an inadmissible reach.
   * @mechanics delegated
   */
  export function leadAnimal(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLeadAnimal>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHumanAnimalLead(context);
  }
}
