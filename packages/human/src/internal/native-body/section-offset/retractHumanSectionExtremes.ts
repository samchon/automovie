import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanConicSectionUnits } from "../../conic/conic-section/humanConicSectionUnits";

/**
 * Retract every 4-extreme conic section of a loft family inward along its
 * four principal normal axes (`+u`, `+v`, `-u`, `-v`) by `distanceMm`,
 * clamped to `maxLeadShare` of each extreme's lead over its two adjacent
 * extremes so convexity and ordering of the conic control box stay valid.
 *
 * Mathematical basis (`Derived` parallel offset + `ESTIMATE` lead share):
 * - A smooth closed curve's inward parallel offset at distance `d` displaces
 *   its four axis-aligned extremes strictly along their own normals while
 *   keeping their orthogonal coordinates and projective shoulder parameters
 *   invariant.
 * - Bounding the retraction by `maxLeadShare * lead` (`0 < maxLeadShare < 1`)
 *   guarantees each extreme strictly leads both adjacent extremes after
 *   retraction (`lead_after >= (1 - maxLeadShare) * lead_before > 0`).
 * - Refuses negative `distanceMm`, `maxLeadShare` outside `(0, 1)`, layouts
 *   without exactly four `(u, v)` extreme pairs, or non-leading input boxes.
 */
export function retractHumanSectionExtremes(
  family: IAutoMovieHumanConicLoft.IFamily,
  distanceMm: number,
  maxLeadShare: number,
): IAutoMovieHumanConicLoft.IFamily {
  if (distanceMm < 0)
    throw new Error("section retraction distance must be non-negative");
  if (!(maxLeadShare > 0 && maxLeadShare < 1))
    throw new Error("section retraction maxLeadShare must lie in (0, 1)");
  const units: string[] = humanConicSectionUnits(family.layout);
  const pairs: number[] = units.flatMap((unit: string, f: number): number[] =>
    unit === "mm" && units[f + 1] === "mm" && evenMmRunBefore(units, f)
      ? [f]
      : [],
  );
  if (pairs.length !== 4)
    throw new Error(
      "retractHumanSectionExtremes: " +
        family.name +
        " has " +
        pairs.length +
        " extremes, not four",
    );
  const values: number[][] = family.values.map((row: number[]): number[] => [
    ...row,
  ]);
  for (let k: number = 0; k < family.knots.length; ++k)
    for (let q: number = 0; q < 4; ++q) {
      function field(extreme: number): number {
        return pairs[extreme]! + (q % 2);
      }
      const sign: number = q < 2 ? 1 : -1;
      const own: number = family.values[field(q)]![k]!;
      const lead: number = Math.min(
        ...[1, 3].map(
          (step: number): number =>
            sign * (own - family.values[field((q + step) % 4)]![k]!),
        ),
      );
      if (lead <= 0)
        throw new Error(
          "retractHumanSectionExtremes: " +
            family.name +
            " extreme " +
            q +
            " at knot " +
            k +
            " does not lead its neighbours",
        );
      values[field(q)]![k] =
        own - sign * Math.min(distanceMm, maxLeadShare * lead);
    }
  return { ...family, values };
}

function evenMmRunBefore(units: readonly string[], f: number): boolean {
  let run: number = 0;
  for (let g: number = f - 1; g >= 0 && units[g] === "mm"; --g) ++run;
  return run % 2 === 0;
}
