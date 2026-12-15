import type { IAutoMovieHumanFootBody } from "@automovie/interface";

import { HUMAN_FOOT_BODY_ORDER } from "../../../internal/foot/foot-body/HUMAN_FOOT_BODY_ORDER";
import { humanFootBodyOf } from "../../../internal/foot/foot-body/humanFootBodyOf";

/**
 * The foot's body from the web ring to the ankle ring, composed of its pieces.
 *
 * Every section lies in the fan's plane at its station ({@link AutoMovieHumanFootFan})
 * and is five pieces between five guides ({@link AutoMovieHumanFootGuide}), each
 * guide owning the jet at its point (place; tangent across the plane at the
 * crest and the contact edges, along its up axis at the borders; curvature from
 * {@link AutoMovieHumanFootSectionJets}): the dorsal-lateral piece, the lateral
 * border's plantar piece, the sole's contact, the medial arch and the
 * dorsal-medial piece of {@link AutoMovieHumanFootArc.BODY}. Each piece
 * owns a fixed share of the section's control points ({@link AutoMovieHumanFootSectors}).
 */
export namespace AutoMovieHumanFootBody {
  /** Control points of a body section. */
  export const ORDER = HUMAN_FOOT_BODY_ORDER;

  /** A foot's body. */
  export function of(
    input: IAutoMovieHumanFootBody.IInput,
  ): IAutoMovieHumanFootBody.IBody {
    return humanFootBodyOf(input);
  }
}
