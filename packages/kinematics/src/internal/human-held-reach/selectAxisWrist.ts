import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { solveContactSpin } from "../human-goals/solveContactSpin";
import { prepareAxisWrist } from "./prepareAxisWrist";

/** Preserve the entered roll whenever possible. For an unkeyed shaft, try
 * the principal directions first and, when a continuous violation measure is
 * supplied, solve the full 1D shaft roll circle [-180, 180] deg. The chosen
 * turn stays part of the attachment for the entire moving goal. Returns
 * undefined when no roll satisfies the arm range. */
export function selectAxisWrist(
  material: Frame,
  entry: Frame,
  first: (placed: Frame) => Frame,
  goal: Frame,
  accepts: (wrist: Frame) => boolean,
  violation?: (wrist: Frame) => number,
): ((placed: Frame) => Frame) | undefined {
  if (accepts(first(goal))) return first;
  for (const roll of [90, -90, 180, 45, -45, 135, -135]) {
    const candidate = prepareAxisWrist(material, entry, undefined, roll);
    if (accepts(candidate(goal))) return candidate;
  }
  if (violation) {
    const chosen = solveContactSpin(-180, 180, 0, (roll) =>
      violation(prepareAxisWrist(material, entry, undefined, roll)(goal)),
    );
    if (chosen !== undefined) {
      const candidate = prepareAxisWrist(material, entry, undefined, chosen);
      if (accepts(candidate(goal))) return candidate;
    }
  }
  return undefined;
}
