import type { IAutoMovieHumanConicLoft } from "@automovie/interface";
import { HUMAN_F1_DRAWN_SHARE } from "./HUMAN_F1_DRAWN_SHARE";
import { humanConicSectionUnits } from "../../conic/conic-section/humanConicSectionUnits";
import { humanF1PairsBefore } from "./humanF1PairsBefore";


/**
 * A family with every section drawn in by a distance: at each knot each of
 * the four extremes moves inward along its own normal, the front and back
 * ones along `u` and the side ones along `v`, and the shoulders, shares of
 * their arcs, stay. A curve's parallel at a distance has its extremes on the
 * normals through the curve's extremes, so the drawn-in extreme keeps its
 * other coordinate. A cutter whose cut is blended is drawn in by the blend's
 * width, which moves the opening's edge out again by about as much.
 *
 * An extreme stays the extreme only while it leads both its neighbours along
 * its own axis, so it moves by the distance or by `DRAWN_SHARE` of its lead
 * over the nearer of them, the smaller. Drawn toward the mean of the extremes
 * by 1.5 mm, the nostril's front extreme, which leads its lateral neighbour
 * by 1.05 mm, kept 0.63 mm of that lead while both moved in both coordinates,
 * and the four extremes left their normals by 0.42 to 1.02 mm. The same move
 * took a trial section from a 0.2 mm lead to a 0.25 mm deficit.
 *
 * @param family The family, whose layout's four extremes come in (u, v)
 *   pairs: front (+u), side (+v), back (-u), side (-v).
 * @param mm The distance, mm.
 */
export function humanF1DrawnIn(
  family: IAutoMovieHumanConicLoft.IFamily,
  mm: number,
): IAutoMovieHumanConicLoft.IFamily {
  const units: string[] = humanConicSectionUnits(family.layout);
  const pairs: number[] = units.flatMap(
    (unit: string, f: number): number[] =>
      unit === "mm" && units[f + 1] === "mm" && humanF1PairsBefore(units, f)
        ? [f]
        : [],
  );
  if (pairs.length !== 4)
    throw new Error(
      "drawnIn: " +
        family.name +
        " has " +
        pairs.length +
        " extremes, not the four of a limb layout without medians",
    );
  const values: number[][] = family.values.map((row: number[]): number[] => [
    ...row,
  ]);
  for (let k: number = 0; k < family.knots.length; ++k)
    for (let q: number = 0; q < 4; ++q) {
      // The first two extremes are maxima of their coordinate, `u` then `v`; the last two are minima of them.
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
          "drawnIn: " +
            family.name +
            "'s extreme " +
            q +
            " at knot " +
            k +
            " does not lead its neighbours",
        );
      values[field(q)]![k] = own - sign * Math.min(mm, HUMAN_F1_DRAWN_SHARE * lead);
    }
  return { ...family, values };
}
