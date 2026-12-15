import type {
  IAutoMovieHumanFootReflection,
  IAutoMovieHumanLimbFrame,
} from "@automovie/interface";

import { humanFootReflectionArcs } from "../../../internal/foot/foot-reflection/humanFootReflectionArcs";
import { humanFootReflectionSample } from "../../../internal/foot/foot-reflection/humanFootReflectionSample";

/**
 * The declared reflection from the left foot's construction to the right's:
 * points mirrored across the midline (z to -z), phase reversed (the right's
 * point at phase t is the mirror of the left's at -t), frames mirrored with
 * `v` turned over so their normals still point up their chains, and a
 * branch's arcs mirrored and reversed in ring order.
 */
export namespace AutoMovieHumanFootReflection {
  /** A left-frame section sample for a side. */
  export function sample(
    s: IAutoMovieHumanLimbFrame.ISample,
    sign: 1 | -1,
  ): IAutoMovieHumanLimbFrame.ISample {
    return humanFootReflectionSample(s, sign);
  }

  /** A left foot's arcs of a ring for a side. */
  export function arcs(
    list: IAutoMovieHumanFootReflection.ArcsList,
    sign: 1 | -1,
  ): IAutoMovieHumanFootReflection.ArcsResult {
    return humanFootReflectionArcs(list, sign);
  }
}
