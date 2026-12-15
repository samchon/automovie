import type {
  IAutoMovieHumanTrunkClosure,
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkState,
} from "@automovie/interface";

import { humanTrunkClosureGirthAt } from "../../../internal/trunk/trunk-closure/humanTrunkClosureGirthAt";
import { humanTrunkClosureGroin } from "../../../internal/trunk/trunk-closure/humanTrunkClosureGroin";
import { humanTrunkClosurePaths } from "../../../internal/trunk/trunk-closure/humanTrunkClosurePaths";
import { humanTrunkClosureTapes } from "../../../internal/trunk/trunk-closure/humanTrunkClosureTapes";

/**
 * The closure of the trunk's tapes and paths on its own surface: each tape
 * at its site on the hull of its own section, reliefs included, bisected until
 * the girth is the tape (generalization.md, Tapes), and each path input
 * moving the landmark it owns until the taut length over the surface reads it
 * (`neckToWaist` the waist, `shoulderToApex` the bust point). The shoulder points
 * stand on the measured biacromial breadth and acromial height, so
 * `acrossShoulder` is a reading of the skin over them. Nothing here changes
 * an input.
 */
export namespace AutoMovieHumanTrunkClosure {
  /**
   * A section's tape at a height on a state, reliefs included.
   *
   * @param ctx The context.
   * @param st The state.
   * @param y Height, mm.
   * @param reliefs The reliefs of the column at that state.
   * @returns The hull girth, mm.
   */
  export function girthAt(
    ctx: IAutoMovieHumanTrunkContext,
    st: IAutoMovieHumanTrunkState,
    y: number,
    reliefs: IAutoMovieHumanTrunkClosure.Reliefs,
  ): number {
    return humanTrunkClosureGirthAt(ctx, st, y, reliefs);
  }

  /**
   * Close every tape at its site on its own section.
   *
   * @param ctx The context.
   * @param st The state, whose widths are moved.
   */
  export function tapes(
    ctx: IAutoMovieHumanTrunkContext,
    st: IAutoMovieHumanTrunkState,
  ): void {
    return humanTrunkClosureTapes(ctx, st);
  }

  /**
   * Move each landmark a path owns until the path reads its input.
   *
   * @param ctx The context.
   * @param st The state, whose landmarks are moved.
   */
  export function paths(
    ctx: IAutoMovieHumanTrunkContext,
    st: IAutoMovieHumanTrunkState,
  ): void {
    return humanTrunkClosurePaths(ctx, st);
  }

  /**
   * The crotch key's half width, from the thigh tape when the leg gives its ratio.
   *
   * @param ctx The context.
   * @param st The state.
   * @returns The half width, mm.
   */
  export function groin(
    ctx: IAutoMovieHumanTrunkContext,
    st: IAutoMovieHumanTrunkState,
  ): number {
    return humanTrunkClosureGroin(ctx, st);
  }
}
