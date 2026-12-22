import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadTape,
  IAutoMovieHumanHeadTapeSource,
} from "@automovie/interface";

import { humanHeadTapeClose } from "../../../internal/head/head-tape/humanHeadTapeClose";
import { humanHeadTapeMaximum } from "../../../internal/head/head-tape/humanHeadTapeMaximum";

/**
 * Close the public tape on a numerically maximizing actual source path.
 * ANSUR's above-brow/ear, front-higher/no-side-tilt protocol defines the
 * admissible planes. Closure fixes the existing G datum as an explicit anterior
 * brow-seat placement convention and searches the cranial vault above nasion,
 * subject to actual ear inequalities. Neither datum is an additional measured
 * personal tape landmark. Search is a bounded numerical observation, not an
 * interval/global optimality proof.
 */
export namespace AutoMovieHumanHeadTape {
  /**
   * Close the retained 1.6..6 cranial diagonal-transfer family on its actual
   * tape. The factory must preserve all four guide curves, public calipers and
   * the original neck/face field below nasion while changing cranial fullness.
   * Ear attachment points must come from that unchanged material region.
   * Existing G supplies the fixed anterior-seat convention independently of the
   * tape target, and posterior tape search stays on the cranial vault above
   * nasion where cranial fullness varies.
   *
   * Cost: every residual is a member whose path maximum needs many complete
   * path measurements. The closure therefore tracks the maximum by
   * continuation between members and certifies only the final member with the
   * complete search (see `solve`), instead of scanning every member completely;
   * the public target, the 1e-8 mm allowance and every refusal are unchanged,
   * and a failed certification repeats the former complete procedure.
   */
  export function close(
    plan: IAutoMovieHumanHeadLayout,
    factory: IAutoMovieHumanHeadTape.CloseFactory,
    attachments: readonly IAutoMovieHumanHeadTape.P2[],
  ): IAutoMovieHumanHeadTape.IResult {
    return humanHeadTapeClose(plan, factory, attachments);
  }

  /**
   * Numerically maximize regular front-higher/no-side-tilt cranial paths.
   */
  export function maximum(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    region: IAutoMovieHumanHeadTape.MaximumRegion,
    attachments: readonly IAutoMovieHumanHeadTape.P2[],
    seed?: IAutoMovieHumanHeadTape.MaximumSeed,
  ): IAutoMovieHumanHeadTape.IPath {
    return humanHeadTapeMaximum(reader, region, attachments, seed);
  }
}
