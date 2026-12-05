import type {
  IAutoMovieHingedArmSpan,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IHingedArmSpanChain } from "./IHingedArmSpanChain";

/**
 * Read a chain's span coefficients.
 * Parameter chain: The chain's rest records.
 * Returns: The coefficients; null for a hinge shorter than 1e-6 or one that
 * cannot change the span (amplitude below `SPAN_EPSILON`).
 */
export function readHingedArmSpan(
  chain: IHingedArmSpanChain,
): IAutoMovieHingedArmSpan.IGeometry | null {
  if (AutoMovieEngineVector3.length(chain.hinge) < 1e-6) return null;
  const hinge: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    chain.hinge,
  );
  const along: number = AutoMovieEngineVector3.dot(hinge, chain.endOffset);
  const swung: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    chain.endOffset,
    AutoMovieEngineVector3.scale(hinge, along),
  );
  const radius: number = AutoMovieEngineVector3.length(swung);
  const k: number =
    AutoMovieEngineVector3.dot(chain.midOffset, chain.midOffset) +
    AutoMovieEngineVector3.dot(chain.endOffset, chain.endOffset) +
    2 *
      along *
      AutoMovieEngineVector3.dot(
        chain.midOffset,
        AutoMovieEngineQuaternion.rotateVector(chain.midRest, hinge),
      );
  let alpha: number = 0;
  let beta: number = 0;
  if (radius >= SPAN_EPSILON) {
    const unit: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      swung,
      1 / radius,
    );
    alpha =
      2 *
      radius *
      AutoMovieEngineVector3.dot(
        chain.midOffset,
        AutoMovieEngineQuaternion.rotateVector(chain.midRest, unit),
      );
    beta =
      2 *
      radius *
      AutoMovieEngineVector3.dot(
        chain.midOffset,
        AutoMovieEngineQuaternion.rotateVector(
          chain.midRest,
          AutoMovieEngineVector3.cross(hinge, unit),
        ),
      );
  }
  const span: number = Math.hypot(alpha, beta);
  return span < SPAN_EPSILON
    ? null
    : { hinge, k, alpha, beta, span, phase: Math.atan2(beta, alpha) };
}

/**
 * Below this the mid joint cannot change the chain's span at all.
 */
const SPAN_EPSILON: number = 1e-9;
