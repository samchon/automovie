import type {
  IAutoMovieHingedArmSpan,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import type { IHingedArmSpanChain } from "./IHingedArmSpanChain";

/**
 * Read a chain's span coefficients.
 * Parameter chain: The chain's rest records.
 * Returns: The coefficients; null for a hinge without length or one that
 * cannot change the span, because the end stands on the hinge's line or the
 * hinge's line passes through the root.
 */
export function readHingedArmSpan(
  chain: IHingedArmSpanChain,
): IAutoMovieHingedArmSpan.IGeometry | null {
  if (AutoMovieGeometryVector3.length(chain.hinge) === 0) return null;
  const hinge: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    chain.hinge,
  );
  const along: number = AutoMovieGeometryVector3.dot(hinge, chain.endOffset);
  const swung: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    chain.endOffset,
    AutoMovieGeometryVector3.scale(hinge, along),
  );
  const radius: number = AutoMovieGeometryVector3.length(swung);
  const near: number = AutoMovieGeometryVector3.length(chain.midOffset);
  const far: number = AutoMovieGeometryVector3.length(chain.endOffset);
  const k: number =
    AutoMovieGeometryVector3.dot(chain.midOffset, chain.midOffset) +
    AutoMovieGeometryVector3.dot(chain.endOffset, chain.endOffset) +
    2 *
      along *
      AutoMovieGeometryVector3.dot(
        chain.midOffset,
        AutoMovieGeometryQuaternion.rotateVector(chain.midRest, hinge),
      );
  let alpha: number = 0;
  let beta: number = 0;
  if (radius > nestedCoordinateRounding(far)) {
    const unit: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      swung,
      1 / radius,
    );
    alpha =
      2 *
      radius *
      AutoMovieGeometryVector3.dot(
        chain.midOffset,
        AutoMovieGeometryQuaternion.rotateVector(chain.midRest, unit),
      );
    beta =
      2 *
      radius *
      AutoMovieGeometryVector3.dot(
        chain.midOffset,
        AutoMovieGeometryQuaternion.rotateVector(
          chain.midRest,
          AutoMovieGeometryVector3.cross(hinge, unit),
        ),
      );
  }
  const span: number = Math.hypot(alpha, beta);
  return span <= nestedCoordinateRounding(2 * near * far)
    ? null
    : { hinge, k, alpha, beta, span, phase: Math.atan2(beta, alpha) };
}
