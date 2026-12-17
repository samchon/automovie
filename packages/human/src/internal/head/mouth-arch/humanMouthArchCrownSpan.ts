import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

import { HUMAN_MOUTH_ROUNDED_END } from "../mouth-construction/HUMAN_MOUTH_ROUNDED_END";
import { humanToothCrownLawRows } from "../mouth-construction/humanToothCrownLawRows";
import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import type { IHumanMouthCrownLaw } from "../mouth-prior/IHumanMouthCrownLaw";
import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import { humanMouthArchContact } from "./humanMouthArchContact";
import { humanMouthArchTangentHalf } from "./humanMouthArchTangentHalf";

/**
 * A crown's widths at its contacts and at its neck that keep each of its
 * sections half the closed film behind every plane it shares with a
 * neighbour.
 *
 * The crown leans about its contacts' section, so its sections stand off the
 * contacts' along its outward direction, toward a neighbour's plane where
 * the arch turns. Each section's largest half width behind a plane is closed
 * (`humanMouthArchTangentHalf`) and independent of the widths, which scale
 * the sections: at and above the contacts the contacts' width scales them,
 * below the contacts the width falls on a straight line to the neck's
 * (`humanToothCrownSections`), and the rounded ends scale the neck's and the
 * last section's. So the contacts' width is the least its sections allow, and
 * the neck's, no wider than Wheeler's, the least that leaves the sections
 * below the contacts. A support in a fixed direction is convex in a conic
 * section's extents and centre, so held sections behind a plane keep the
 * straight lines between them behind it.
 *
 * @param tooth The tooth's Wheeler crown.
 * @param centre The contacts' section's centre in plan, `[lateral, depth]`.
 * @param along The crown's mesiodistal direction in plan.
 * @param planes Each shared plane's point and unit normal toward it, in plan.
 * @returns The crown's widths at its contacts and at its neck, mm.
 */
export function humanMouthArchCrownSpan(
  tooth: IAutoMovieHumanMouthPrior.ITooth,
  centre: readonly [number, number],
  along: readonly [number, number],
  planes: readonly { point: readonly [number, number]; toward: readonly [number, number] }[],
): { width: number; neck: number } {
  const law: IHumanMouthCrownLaw = HUMAN_MOUTH_PRIOR_CROWN[tooth.kind];
  const outward: [number, number] = [-along[1], along[0]];
  const lean: number = law.lean / Math.hypot(1, law.lean);
  const upright: number = 1 / Math.hypot(1, law.lean);
  const contact: number = humanMouthArchContact(tooth);

  // The largest half width of a section `above` the neck with its reaches.
  function bound(above: number, labial: number, lingual: number): number {
    const at: [number, number] = [
      centre[0] + (above - contact) * lean * outward[0],
      centre[1] + (above - contact) * lean * outward[1],
    ];
    return Math.min(
      ...planes.map(({ point, toward }): number => {
        const facing: number = (toward[0] * outward[0] + toward[1] * outward[1]) * upright;
        return humanMouthArchTangentHalf(
          toward[0] * (point[0] - at[0]) + toward[1] * (point[1] - at[1]) - HUMAN_MOUTH_CLOSED / 2,
          Math.abs(toward[0] * along[0] + toward[1] * along[1]),
          Math.abs(facing) * (facing > 0 ? labial : lingual) * tooth.depth,
          law.shoulder,
        );
      }),
    );
  }
  const rows: [number, number, number, number][] = humanToothCrownLawRows(law);
  const [last, width, labial, lingual] = rows.at(-1)!;
  let half: number = Infinity;
  for (const [share, w, l, g] of rows)
    if (share >= law.contact)
      half = Math.min(half, bound(share * tooth.height, l, g) / w);
  for (const [share, reach] of HUMAN_MOUTH_ROUNDED_END) {
    const above: number = tooth.height - share * (1 - last) * tooth.height;
    half =
      Math.min(half, bound(above, labial * reach, lingual * reach) / (width * reach));
  }
  let neck: number = tooth.neck / 2;
  for (const [share, , l, g] of rows)
    if (share < law.contact) {
      const t: number = share / law.contact;
      neck =
        Math.min(neck, (bound(share * tooth.height, l, g) - t * half) / (1 - t));
    }
  const [, , cervicalLabial, cervicalLingual] = rows[0]!;
  for (const [share, reach] of HUMAN_MOUTH_ROUNDED_END) {
    const above: number = -(1 - share) * (HUMAN_MOUTH_PRIOR_GINGIVA / 2);
    neck =
      Math.min(neck, bound(above, cervicalLabial * reach, cervicalLingual * reach) / reach);
  }
  if (!(neck > 0 &&
    half > 0))
    throw new Error(`${tooth.name} has no width behind its neighbours' planes`);
  return { width: 2 * half, neck: 2 * neck };
}
