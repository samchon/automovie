import type {
  IAutoMovieHumanHeadLipContact,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadLipContactCreate } from "../internal/head/head-lip-contact/humanHeadLipContactCreate";

/**
 * Original mass contact and both lip borders in one declared level chart. Each
 * border is the signed native-parent chord of its supplied Euclidean height
 * from the resting curve. This reads original scalar functions; it neither
 * projects an emitted mesh nor changes a supplied height.
 *
 * @evidence contracts/common.md#principled-implementation Inverts the actual forward native branch, then differentiates the chord equation and its secant frame from original world total2.
 * @evidence contracts/common.md#clear-and-simple-design One immutable parent admission serves the resting reader and both regional border consumers.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No profile residual, copied conic coefficient, fitted mesh or fabricated pole derivative supplies a border.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes native incidence and public chord from bulk relief and whole-footprint containment.
 * @evidence contracts/performance.md#efficient-algorithms Parent scalar admission is linear in its knots. Each field query prepares one section and uses at most 56 native phase steps; a border uses at most 48 safeguarded chord steps plus its original world2 reads, retaining the source and axis owners' costs.
 * @evidence contracts/performance.md#reuse-equivalent-work The two lips borrow the same parent preparation and resting law; each lip may retain only its latest resulting section.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The returned contact retains its original parent and admitted scalar source; query temporaries and vectors have call scope, with no global cache.
 */
export namespace AutoMovieHumanHeadLipContact {
  /**
   * Admit one original level field, retaining the actual source and axis.
   * Queries reject unsupported charts and domains instead of moving a point.
   */
  export function create(
    parent: IAutoMovieViewPart,
    height: number,
  ): IAutoMovieHumanHeadLipContact.IContact {
    return humanHeadLipContactCreate(parent, height);
  }
}
