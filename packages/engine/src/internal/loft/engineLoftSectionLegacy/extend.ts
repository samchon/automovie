import type { AutoMovieLoftSectionLegacyRows, IAutoMovieLoftSectionLegacy } from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Extend endpoint basis coefficients quadratically by a station displacement.
 *
 * Throws for incomplete rows or an overflowing value.
 */
export function extend(
  rows: AutoMovieLoftSectionLegacyRows,
  order: number,
  displacement: number,
  derivative: 0 | 2,
): IAutoMovieLoftSectionLegacy.IPrepared {
  if (
    rows.length !== 3 ||
    !rows.every((row: readonly number[]): boolean => row.length === 2 * order)
  )
    throw new Error(
      "A basis extension needs complete endpoint coefficient2.",
    );
  // Each product and sum of the quadratic extension is refused where it
  // overflows binary64.
  const value: number[] = rows[0].map((v: number, q: number): number =>
    representable(
      representable(v + representable(displacement * rows[1][q]!)) +
        representable(
          representable(representable(0.5 * displacement) * displacement) *
            rows[2][q]!,
        ),
      "The declared basis extension value row overflows.",
    ),
  );
  if (derivative === 0) return { kind: "value", order, rows: [value] };
  const first: number[] = rows[1].map((v: number, q: number): number =>
    representable(
      v +
        representable(
          displacement * rows[2][q]!,
          "The declared basis extension physical first derivative row overflows.",
        ),
      "The declared basis extension physical first derivative row overflows.",
    ),
  );
  return { kind: "jet", order, rows: [value, first, [...rows[2]]] };
}

/** Return a product or sum, throwing its own message where it overflows. */
function representable(
  result: number,
  message: string = "The declared basis extension value row overflows.",
): number {
  if (AutoMovieEngineMath.overflowsBinary64(result)) throw new Error(message);
  return result;
}
