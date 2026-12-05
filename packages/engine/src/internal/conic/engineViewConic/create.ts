import type { IAutoMovieViewConic } from "@automovie/interface";
import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";
import { AutoMovieEngineConicPreparation } from "../../../geometry/AutoMovieEngineConicPreparation";

/** Prepare exact conics and only their necessary shared-curvature supports. */
export function create(
  extents: readonly number[],
  shoulders: readonly number[],
  curvatures: readonly number[],
): IAutoMovieViewConic.ICurve {
  const curve: IAutoMovieViewConic.ICurve = AutoMovieEngineConicPreparation.geometry(
    AutoMovieEngineConicFieldJet.NUMBER,
    extents,
    shoulders,
    curvatures,
  );

  // Geometry-only field preparation never pays for these numerical observations.
  for (const arc of curve.quarters)
    arc.parameters = Array.from(
      { length: 17 },
      (_: unknown, i: number): number =>
        i === 0
          ? 0
          : i === 16
            ? 1
            : turned(arc.extents[0], arc.extents[1], arc.shoulder, i / 16),
    );
  return curve;
}

/**
 * Read the bounded native-turn partition that splits numerical quadrature.
 *
 * Normalized extents preserve its angular meaning.
 */
function turned(a: number, b: number, r: number, share: number): number {
  const scale: number = Math.max(a, b);
  const A: number = a / scale;
  const B: number = b / scale;
  const w: number = AutoMovieEngineConicArcField.weight(
    AutoMovieEngineConicFieldJet.NUMBER,
    r,
  );
  const target: number = share * Math.PI;
  let low: number = 0;
  let high: number = 1;
  for (let k: number = 0; k < 60; k++) {
    const t: number = (low + high) / 2;
    const s: number = 1 - t;
    const D: number = s * s + 2 * w * t * s + t * t;
    const D1: number = -2 * s + 2 * w * (1 - 2 * t) + 2 * t;
    const x: number = A * (s * s + 2 * w * t * s);
    const y: number = B * (2 * w * t * s + t * t);
    const dx: number = (-2 * s * A + 2 * w * (1 - 2 * t) * A) * D - x * D1;
    const dy: number = (2 * w * (1 - 2 * t) * B + 2 * t * B) * D - y * D1;
    if (Math.atan2(dy, dx) - Math.PI / 2 + Math.atan2(y, x) < target) low = t;
    else high = t;
  }
  return (low + high) / 2;
}
