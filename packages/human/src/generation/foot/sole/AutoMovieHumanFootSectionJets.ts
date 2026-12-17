import type { IAutoMovieHumanFootSectionJets } from "@automovie/interface";

import { humanFootSectionJetsPrepareJets } from "../../../internal/foot/foot-section-jets/humanFootSectionJetsPrepareJets";

/**
 * The jets a body section's five guide points own: place, unit tangent in the
 * sense the ring runs (the crest toward the lateral side), and curvature.
 *
 * The crest and the two borders keep their tangent across or along the plane
 * (right at the crest, down at the lateral border, up at the medial border)
 * with the junction's derived curvature ({@link AutoMovieHumanFootJunction}).
 * The two contact edges take their tangent and curvature from the floor's to
 * their neighbours' over the heel corner's height
 * ({@link AutoMovieHumanFootEdgeHandover}). Each jet is what both arcs meeting
 * at the point copy through `AutoMovieHumanSeam.adopt`, so they meet G2.
 */
export namespace AutoMovieHumanFootSectionJets {
  /** Prepare the heel corner before reading the jets of a section's five points. */
  export function prepareJets(
    corner: number,
  ): (
    input: IAutoMovieHumanFootSectionJets.IInput,
  ) => IAutoMovieHumanFootSectionJets.IJets {
    return humanFootSectionJetsPrepareJets(corner);
  }
}
