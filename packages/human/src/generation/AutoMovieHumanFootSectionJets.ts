import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanFootArc,
  IAutoMovieHumanFootSectionJets,
} from "@automovie/interface";

import { AutoMovieHumanFootEdgeHandover } from "./AutoMovieHumanFootEdgeHandover";
import { AutoMovieHumanFootJunction } from "./AutoMovieHumanFootJunction";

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
  ): (input: IAutoMovieHumanFootSectionJets.IInput) => IAutoMovieHumanFootSectionJets.IJets {
    const weight: (height: number) => number =
      AutoMovieHumanFootEdgeHandover.prepareCorner(corner);
    return (input: IAutoMovieHumanFootSectionJets.IInput): IAutoMovieHumanFootSectionJets.IJets =>
      readJets(input, weight);
  }

  function readJets(
    input: IAutoMovieHumanFootSectionJets.IInput,
    weight: (height: number) => number,
  ): IAutoMovieHumanFootSectionJets.IJets {
    const p: IAutoMovieHumanFootSectionJets.IPoints = input.points;
    const right: AutoMovieVector2Tuple = [1, 0];
    const down: AutoMovieVector2Tuple = [0, -1];
    const up: AutoMovieVector2Tuple = [0, 1];
    function jet(
      point: AutoMovieVector2Tuple,
      tangent: AutoMovieVector2Tuple,
      curvature: number,
    ): IAutoMovieHumanFootArc.IJet {
      return ({ point, tangent, curvature });
    }

    // The contact edges leave the floor round the heel's corner.
    const lateral: number = weight(input.heights.lateral);
    const tl: AutoMovieVector2Tuple = AutoMovieHumanFootEdgeHandover.tangent(
      lateral,
      p.lateral,
      p.contactLateral,
      p.contactMedial,
    );
    const medial: number = weight(input.heights.medial);
    const tm: AutoMovieVector2Tuple = AutoMovieHumanFootEdgeHandover.tangent(
      medial,
      p.contactLateral,
      p.contactMedial,
      p.medial,
    );

    return {
      crest: jet(
        p.crest,
        right,
        AutoMovieHumanFootJunction.curvature(p.crest, right, [
          p.lateral,
          p.medial,
        ]),
      ),
      lateral: jet(
        p.lateral,
        down,
        AutoMovieHumanFootJunction.curvature(p.lateral, down, [
          p.crest,
          p.contactLateral,
        ]),
      ),
      medial: jet(
        p.medial,
        up,
        AutoMovieHumanFootJunction.curvature(p.medial, up, [
          p.contactMedial,
          p.crest,
        ]),
      ),
      contactLateral: jet(
        p.contactLateral,
        tl,
        lateral *
          AutoMovieHumanFootJunction.curvature(p.contactLateral, tl, [
            p.lateral,
            p.contactMedial,
          ]),
      ),
      contactMedial: jet(
        p.contactMedial,
        tm,
        medial *
          AutoMovieHumanFootJunction.curvature(p.contactMedial, tm, [
            p.contactLateral,
            p.medial,
          ]),
      ),
    };
  }
}
