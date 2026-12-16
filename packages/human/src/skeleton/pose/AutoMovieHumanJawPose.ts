import type {
  IAutoMovieHumanJawArticulation,
  IAutoMovieHumanJawPose,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import { humanJawOpening } from "../../internal/skin-rig/humanJawOpening";
import { humanJawSeparation } from "../../internal/skin-rig/humanJawSeparation";
import { readHumanJawPose } from "../../internal/skin-rig/readHumanJawPose";
import { readHumanJawSeparation } from "../../internal/skin-rig/readHumanJawSeparation";

/**
 * The jaw's articulation on a prepared skin, from the opening, protrusion and
 * lateral excursion a jaw pose names.
 */
export namespace AutoMovieHumanJawPose {
  /**
   * Turn a jaw pose into the jaw joint's flexion and the jaw channels'
   * weights, to pose a skin instance with.
   *
   * @param prepared The prepared skin, whose jaw the pose moves.
   * @param pose The jaw pose, millimetres.
   * @returns The flexion, degrees, and the channel weights.
   */
  export function read(
    prepared: { readonly jaw: IAutoMovieHumanPreparedSkinJaw },
    pose: IAutoMovieHumanJawPose,
  ): IAutoMovieHumanJawArticulation {
    return readHumanJawPose(prepared.jaw, pose);
  }

  /**
   * Travel of the lower central edge midpoint from its neutral position.
   *
   * @param prepared The prepared skin.
   * @param flexion The jaw's flexion, degrees.
   * @returns The opening command in millimetres, zero at rest.
   */
  export function opening(
    prepared: { readonly jaw: IAutoMovieHumanPreparedSkinJaw },
    flexion: number,
  ): number {
    return humanJawOpening(prepared.jaw, flexion);
  }

  /**
   * Absolute ruler distance, including overjet and signed overlap at rest.
   * The two central edge midpoints supply the endpoints in millimetres.
   */
  export function separation(
    prepared: { readonly jaw: IAutoMovieHumanPreparedSkinJaw },
    flexion: number,
  ): number {
    return humanJawSeparation(prepared.jaw, flexion);
  }

  /**
   * Read an absolute ruler measurement on the increasing branch only.
   * The distance can have two solutions when the teeth overlap at rest.
   * Use `read` for continuous animation from neutral.
   *
   * @param prepared A jaw with a registered upper and lower incisal edge.
   * @param separation Straight interedge distance in millimetres.
   * @returns The articulation for that distance on the opening branch.
   * @throws When no registered solution exists on this branch.
   */
  export function readSeparation(
    prepared: { readonly jaw: IAutoMovieHumanPreparedSkinJaw },
    separation: number,
  ): IAutoMovieHumanJawArticulation {
    return readHumanJawSeparation(prepared.jaw, separation);
  }
}
