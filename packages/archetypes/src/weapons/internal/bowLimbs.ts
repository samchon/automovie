import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBow } from "../AutoMovieArchetypeBow";

/*
 * Each limb's turn against the string's travel: the table a bow's `upperLimb`
 * and `lowerLimb` follow, and what `createBow.limbs` gives.
 * Parameter half: The positive limb-tip height from the grip, half the length
 * nock to nock, metres.
 * Parameter brace: The positive braced-string distance behind the grip,
 * metres.
 * Parameter travel: Nonnegative full string travel, metres, admitting the
 * fixed limb/string triangle.
 * Returns: Rows of string travel, metres, and limb turn, degrees, from brace to
 * full draw; a zero stroke has just the neutral row.
 * For invalid or impossible geometry,
 * unrepresentable intermediate geometry or insufficient binary64 travel
 * resolution.
 */
export function bowLimbs(
  half: number,
  brace: number,
  travel: number,
): [number, number][] {
  for (const [axis, value] of [
    ["half", half],
    ["brace", brace],
  ] as const)
    if (value <= 0)
      refuse(
        axis,
        value,
        "a bow's limb and brace dimensions need positive lengths",
      );
  if (travel < 0)
    refuse("travel", travel, "a string draw needs nonnegative travel");
  const reach: number = Math.hypot(half, brace);
  const nock: number = brace + travel;
  if (Math.abs(reach) === Infinity || Math.abs(nock) === Infinity)
    refuse(
      "geometry",
      travel,
      "the limb reach or drawn nock lies outside the coordinate range",
    );
  if (travel > 0 && nock <= brace)
    refuse(
      "geometry",
      travel,
      "the positive draw is below the drawn nock's representable resolution",
    );
  if (nock - reach > half)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "bow",
      axis: "travel",
      value: travel,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: reach - brace + half,
        unit: "m",
      },
      reason:
        "the drawn nock must form a triangle with the fixed limb and string half",
      fix: "keep the travel nonnegative and within the limb/string triangle",
    });
  if (travel === 0) return [[0, 0]];
  const alpha: number = Math.atan2(brace, half);
  function turn(x: number): number {
    const n: number = brace + x;
    const ratio: number = (n / reach + (brace / n) * (brace / reach)) / 2;
    const result: number =
      (Math.asin(ratio) - alpha) / AutoMovieArchetypeUnits.DEGREE;
    if (Math.abs(ratio) > 1)
      refuse("geometry", x, "the limb's turn has no real inverse-sine value");
    return result;
  }

  // The string's half length read between rows from the linearly read turn.
  function gap(x: number, turned: number): number {
    const phi: number = turned * AutoMovieArchetypeUnits.DEGREE;
    const y: number = reach * Math.cos(alpha + phi);
    const z: number = reach * Math.sin(alpha + phi);
    const result: number = Math.abs(Math.hypot(y, z - (brace + x)) - half);
    if (Math.abs(result) === Infinity)
      refuse("geometry", x, "the sampled string gap is not representable");
    return result;
  }
  const rows: [number, number][] = [[0, 0]];
  function fill(a: number, b: number): void {
    const middle: number = a + (b - a) / 2;
    const ta: number = turn(a);
    const tb: number = turn(b);
    if (gap(middle, (ta + tb) / 2) > AutoMovieArchetypeBow.STRING) {
      if (middle === a || middle === b)
        refuse(
          "geometry",
          middle,
          "binary64 travel resolution cannot satisfy the string midpoint criterion",
        );
      fill(a, middle);
      fill(middle, b);
    } else rows.push([b, tb]);
  }
  fill(0, travel);
  return rows;

  /*
   * Refuse unsupported geometry before an unrepresentable table or a
   * nonterminating subdivision escapes.
   */
  function refuse(axis: string, value: number, reason: string): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "bow",
      axis,
      value,
      reason,
      feasible: null,
      fix: "give positive limb and brace lengths with a representable feasible draw",
    });
  }
}
