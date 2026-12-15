import type {
  IAutoMovieHumanHeadLipContact,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadLipContactCreate } from "../../../internal/head/head-lip-contact/humanHeadLipContactCreate";

/**
 * Original mass contact and both lip borders in one declared level chart. Each
 * border is the signed native-parent chord of its supplied Euclidean height
 * from the resting curve. This reads original scalar functions; it neither
 * projects an emitted mesh nor changes a supplied height.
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
