import type {
  IAutoMovieHumanBodyLane,
  IAutoMovieLoftChain,
  IAutoMovieLoftContract,
  IAutoMovieSolidBody,
} from "@automovie/interface";

import { humanBodyPublicationOf } from "../../internal/body-anatomy/body-publication/humanBodyPublicationOf";

/**
 * Publish finite realized chains and only bodies whose complete face owners
 * survived; no source construction is repeated.
 */
export namespace AutoMovieHumanBodyPublication {
  /**
   * The chains and bodies that can be published: a chain holding a non-finite
   * number in any layer (a section, a slope, a curvature, a plane or its
   * station derivatives) is left out with one diagnostic, and every body naming
   * it with it, because the skin's station bisection over such a chain never
   * meets its tolerance (`construction.md`: a piece that cannot keep its
   * contract records one diagnostic and the figure is still made).
   *
   * @param chains The built chains.
   * @param bodies The realized bodies; one naming a chain left out is left out
   *   with it.
   * @param diagnostics Where each dropped chain and body is recorded.
   * @returns The finite chains and the bodies whose chains all remain.
   */
  export function of(
    chains: IAutoMovieLoftChain[],
    bodies: IAutoMovieSolidBody.IPublished[],
    diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  ): IAutoMovieHumanBodyLane.IOutput {
    return humanBodyPublicationOf(chains, bodies, diagnostics);
  }
}
