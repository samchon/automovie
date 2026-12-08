import type { IHumanNoseLawInput } from "./IHumanNoseLawInput";

/**
 * Solve pronasale `[stationFromSubnasaleMm, anteriorProjectionMm]` in the
 * nasal sagittal frame by the Euclidean law of cosines on the triangle
 * `(subnasale, nasion, pronasale)`.
 *
 * Basis: `Derived` exact Euclidean triangulation with zero free coefficients.
 * Refuses non-positive side lengths or degenerate triangles violating the
 * strict triangle inequality.
 */
export function humanNoseLawTip(nose: IHumanNoseLawInput): [number, number] {
  if (!(nose.height > 0 && nose.protrusion > 0 && nose.bridge > 0))
    throw new Error("nose law: height, protrusion, and bridge length must be positive");
  const station: number =
    (nose.height ** 2 + nose.protrusion ** 2 - nose.bridge ** 2) /
    (2 * nose.height);
  const aheadSq: number = nose.protrusion ** 2 - station ** 2;
  if (!(aheadSq > 0))
    throw new Error(
      "nose law: the height, the protrusion and the bridge length close no triangle",
    );
  return [station, Math.sqrt(aheadSq)];
}
