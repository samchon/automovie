import type {
  IAutoMovieHumanNail,
  IAutoMovieHumanNailLoop,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { humanNailLoopCreate } from "../../../internal/digit/nail-loop/humanNailLoopCreate";

/**
 * The curve a nail's plate and its digit meet on, as a declared loop on the digit's chart (`IAutoMovieConstructionJoin.loop`).
 *
 * The law knows where the two meet: inside the nail's outline the bedded skin lies under the plate's upper face, outside it over it,
 * and at the free edge the plate's cap comes down through the skin. The loop is that crossing read on the two lofted surfaces
 * themselves, so both share it within the solve: along each ray of the chart ellipse about the outline's middle
 * (`AutoMovieHumanNail.INail.outline`), the share of the ellipse at which the skin's point stands on the plate's upper face. Nothing
 * is traced or searched by the engine, and the loop's corners are the outline's own.
 */
export namespace AutoMovieHumanNailLoop {
  /** A lofted chain, as the engine publishes it. */
  export type Chain = NonNullable<IAutoMovieViewLoft.IResult["chain"]>;

  /**
   * The loop of one nail.
   *
   * @param nail The nail.
   * @param plate The plate's lofted chain.
   * @param host The digit's lofted chain, with its bed.
   * @param tip The station of the digit's tip, mm.
   * @param count The join's columns.
   */
  export function create(
    nail: IAutoMovieHumanNail.INail,
    plate: Chain,
    host: Chain,
    tip: number,
    count: number,
  ): IAutoMovieHumanNailLoop.ILoop {
    return humanNailLoopCreate(nail, plate, host, tip, count);
  }
}
