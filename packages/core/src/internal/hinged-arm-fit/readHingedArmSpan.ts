import type {
  IAutoMovieHingedArmSpan,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { IHingedArmSpanChain } from "./IHingedArmSpanChain";
import { SPAN_EPSILON } from "./SPAN_EPSILON";

/**
 * Read a chain's span coefficients.
 * Parameter chain: The chain's rest records.
 * Returns: The coefficients; null for a hinge shorter than 1e-6 or one that
 * cannot change the span (amplitude below `SPAN_EPSILON`).
 */
export function readHingedArmSpan(
  chain: IHingedArmSpanChain,
): IAutoMovieHingedArmSpan.IGeometry | null {
  if (AutoMovieCoreVector3.length(chain.hinge) < 1e-6) return null;
  const hinge: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(chain.hinge);
  const along: number = AutoMovieCoreVector3.dot(hinge, chain.endOffset);
  const swung: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    chain.endOffset,
    AutoMovieCoreVector3.scale(hinge, along),
  );
  const radius: number = AutoMovieCoreVector3.length(swung);
  const k: number =
    AutoMovieCoreVector3.dot(chain.midOffset, chain.midOffset) +
    AutoMovieCoreVector3.dot(chain.endOffset, chain.endOffset) +
    2 *
      along *
      AutoMovieCoreVector3.dot(
        chain.midOffset,
        AutoMovieCoreQuaternion.rotateVector(chain.midRest, hinge),
      );
  let alpha: number = 0;
  let beta: number = 0;
  if (radius >= SPAN_EPSILON) {
    const unit: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      swung,
      1 / radius,
    );
    alpha =
      2 *
      radius *
      AutoMovieCoreVector3.dot(
        chain.midOffset,
        AutoMovieCoreQuaternion.rotateVector(chain.midRest, unit),
      );
    beta =
      2 *
      radius *
      AutoMovieCoreVector3.dot(
        chain.midOffset,
        AutoMovieCoreQuaternion.rotateVector(
          chain.midRest,
          AutoMovieCoreVector3.cross(hinge, unit),
        ),
      );
  }
  const span: number = Math.hypot(alpha, beta);
  return span < SPAN_EPSILON
    ? null
    : { hinge, k, alpha, beta, span, phase: Math.atan2(beta, alpha) };
}
