import type {
  AutoMovieHumanSex,
  IAutoMovieGeometryError,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadLane,
  IAutoMovieHumanHeadPlacement,
  IAutoMovieHumanNeckSource,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_HEAD_LANE_SEARCH } from "../../../internal/head/head-lane/HUMAN_HEAD_LANE_SEARCH";
import { humanHeadLaneCreate } from "../../../internal/head/head-lane/humanHeadLaneCreate";
import { humanHeadLanePrepare } from "../../../internal/head/head-lane/humanHeadLanePrepare";

/**
 * The head lane as the figure consumes it: the head's construction subtree
 * (`AutoMovieHumanHeadTree`) from the person's inputs and its shared regular
 * neck boundary. The head mass and trunk consume that original boundary before
 * lofting; the body continues their open ends without a search or a hidden
 * overlap. Retained fold metadata serves existing lane readers.
 *
 * The layout reads the neck's generating curves, with the tragion at its
 * published drop, each auricle's top at its own published height and the face
 * plan's exponent from the supplied inputs. Globe frames use the same
 * profile/recess seat as the tree's orbit cutters; they are records until the
 * eye module supplies its globe and lid parts.
 */
export namespace AutoMovieHumanHeadLane {
  /**
   * The head lane of a person.
   *
   * @param inputs The head construction's inputs
   *   (`AutoMovieHumanBodyLaw.headInputs`).
   * @param sex The person's sex.
   * @param neck The pure generating source shared with the transitional trunk
   *   adapter; its bottom mean locates the head mass's internal overlap.
   * @returns The subtree and its fold.
   */
  export function create(
    inputs: IAutoMovieHumanHeadInputs,
    sex: AutoMovieHumanSex,
    neck: IAutoMovieHumanNeckSource.IOutput,
    prepared?: IAutoMovieHumanHeadLane.IPrepared,
  ): IAutoMovieResult<IAutoMovieHumanHeadLane.IOutput, IAutoMovieGeometryError, null> {
    return humanHeadLaneCreate(inputs, sex, neck, prepared);
  }

  /**
   * Prepare the exact material source and body/appearance records first.
   */
  export function prepare(
    inputs: IAutoMovieHumanHeadInputs,
    sex: AutoMovieHumanSex,
    neck: IAutoMovieHumanNeckSource.IOutput,
    shared?: IAutoMovieHumanHeadPlacement.IOutput,
  ): IAutoMovieResult<IAutoMovieHumanHeadLane.IPrepared, IAutoMovieGeometryError, null> {
    return humanHeadLanePrepare(inputs, sex, neck, shared);
  }

  /**
   * Existing share of the head-mass station range used by the body's neck-fold
   * search.
   */
  export const SEARCH = HUMAN_HEAD_LANE_SEARCH;
}
