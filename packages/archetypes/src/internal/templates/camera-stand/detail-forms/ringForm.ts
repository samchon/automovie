import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

/**
 * A ring open round local Y from the closed section of its wall.
 *
 * @param section Shares of the wall from its bore, 0, to its outside, 1, and of the height,
 *   up the outside and down the bore, with a further rise in shares of the wall. The last
 *   point joins the first.
 * @param bore The bore's share of the radius, or `"square"` for a wall as thick as the ring is
 *   high. That of the part itself when absent, which a solid part does not have.
 */
export function ringForm(
  section: readonly (readonly [share: IDetailForm.Length<never>, height: IDetailForm.Length<never>, rise?: number])[],
  bore?: IDetailForm.Length<never> | "square",
): IDetailForm.Dress {
  // The wall is two of its units, and a stated one is a share of the radius.
  const wall = bore === undefined || bore === "square" ? 2 : difference<never>(1, bore);
  const points = section.map(([share, height, rise = 0]) => [
    bore === undefined ? share : bore === "square" ? [1, difference<never>(scaled<never>(2, share), 2)] as const : sum<never>(bore, scaled<never>(share, wall)),
    rise === 0 ? height : [height, scaled<never>(rise, wall)] as const,
  ] as const);
  return {
    type: "finish",
    unit: bore === undefined ? "wall" : bore === "square" ? "y" : "x",
    bodies: [
      {
        form: {
          type: "turned",
          ...(bore === undefined && { wall: true as const }),
          meridian: [...points, points[0]!],
        },
      },
    ],
  };
}
