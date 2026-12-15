import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegAxis,
  IAutoMovieHumanLegReflection,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanLegReflectionPlaced } from "../../internal/leg/leg-reflection/humanLegReflectionPlaced";
import { humanLegReflectionSided } from "../../internal/leg/leg-reflection/humanLegReflectionSided";

/**
 * The right leg as the left's reflection (rule J6).
 *
 * Reflection reverses polar phase: the right leg's point at phase t is the
 * mirror of the canonical point at -t, its in-plane axis `v` turned over so
 * that sections keep their sense round the chain. The ankle and crotch keys are
 * read in the canonical frame through the same reflection, so both legs come
 * from one family.
 */
export namespace AutoMovieHumanLegReflection {
  /**
   * A canonical frame, or its station derivative, on a side: the origin and `u`
   * mirrored, and `v` mirrored and turned over, a linear map either way.
   *
   * @param f The canonical frame.
   * @param sign 1 for the left side, -1 for the right.
   */
  export function placed(
    f: IAutoMovieHumanLegAxis.IFrame,
    sign: 1 | -1,
  ): IAutoMovieLoftSectionFrame {
    return humanLegReflectionPlaced(f, sign);
  }

  /**
   * Control values of canonical in-plane samples on a side.
   *
   * @param local Section points `[x, z, lift]` in the canonical plane, one per
   *   phase.
   * @param sign 1 for the left side, -1 for the right.
   */
  export function sided(
    local: readonly AutoMovieVector3Tuple[],
    sign: 1 | -1,
  ): IAutoMovieHumanLegReflection.ISidedResult {
    return humanLegReflectionSided(local, sign);
  }
}
