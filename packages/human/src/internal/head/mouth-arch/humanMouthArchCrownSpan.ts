import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanMouthPrior,
} from "@automovie/interface";

import { humanCrownLawSketches } from "../mouth-construction/humanCrownLawSketches";
import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import type { IHumanMouthCrownLaw } from "../mouth-prior/IHumanMouthCrownLaw";
import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import { humanMouthArchContact } from "./humanMouthArchContact";

/**
 * A crown's widths at its contacts and at its neck that keep each of its
 * sketches half the closed film behind every plane it shares with a
 * neighbour.
 *
 * The crown leans about its contacts' sketch, so its other sketches stand off
 * that one along its outward direction, toward a neighbour's plane where the
 * arch turns. A sketch is linear in its half width, so each reading of it
 * (`humanCrownLawSketches`) allows one largest half width behind a plane, and
 * the least of them holds for the sketch. The contacts' width scales the
 * sketches at and above the contacts. Below them the width falls on a straight
 * line to the neck's (`humanToothCrownSections`). So the contacts' width is the
 * least that its sketches allow, and the neck's, no wider than Wheeler's, the
 * least that leaves the sketches below the contacts.
 *
 * @param tooth The tooth's Wheeler crown.
 * @param centre The contacts' sketch's centre in plan, `[lateral, depth]`.
 * @param along The crown's mesiodistal direction in plan.
 * @param planes Each shared plane's point and unit normal toward it, in plan.
 * @returns The crown's widths at its contacts and at its neck, mm, or null where
 *   no width keeps the crown behind the planes.
 */
export function humanMouthArchCrownSpan(
  tooth: IAutoMovieHumanMouthPrior.ITooth,
  centre: readonly [number, number],
  along: readonly [number, number],
  planes: readonly { point: readonly [number, number]; toward: readonly [number, number] }[],
): { width: number; neck: number } | null {
  const law: IHumanMouthCrownLaw = HUMAN_MOUTH_PRIOR_CROWN[tooth.kind];
  const outward: [number, number] = [-along[1], along[0]];
  const length: number = AutoMovieGeometryMath.hypot(1, law.lean);
  const lean: number = law.lean / length;
  const upright: number = 1 / length;
  const contact: number = humanMouthArchContact(tooth);

  // The largest half width of a sketch `above` the neck.
  function bound(
    above: number,
    readings: readonly AutoMovieVector2Tuple[],
  ): number {
    const at: [number, number] = [
      centre[0] + (above - contact) * lean * outward[0],
      centre[1] + (above - contact) * lean * outward[1],
    ];
    let half: number = Infinity;
    for (const { point, toward } of planes) {
      const room: number =
        toward[0] * (point[0] -
          at[0]) + toward[1] * (point[1] -
          at[1]) -
          HUMAN_MOUTH_CLOSED / 2;
      const across: number = Math.abs(
        toward[0] * along[0] + toward[1] * along[1],
      );
      const facing: number = (toward[0] * outward[0] +
        toward[1] * outward[1]) *
        upright;
      for (const [side, front] of readings)
        if (side > 0)
          half =
            Math.min(half, (room - facing * front * tooth.depth) / (across * side));
    }
    return half;
  }
  const sketches: ReturnType<typeof humanCrownLawSketches> = humanCrownLawSketches(
    tooth.kind,
  );
  let half: number = Infinity;
  for (const { at, readings } of sketches)
    if (at >= law.contact)
      half = Math.min(half, bound(at * tooth.height, readings));
  let neck: number = tooth.neck / 2;
  for (const { at, readings } of sketches)
    if (at < law.contact) {
      const t: number = at / law.contact;
      neck =
        Math.min(neck, (bound(at * tooth.height, readings) - t * half) / (1 - t));
    }
  return neck > 0 && half > 0 ? { width: 2 * half, neck: 2 * neck } : null;
}
