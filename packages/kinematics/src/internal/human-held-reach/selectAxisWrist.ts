import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { prepareAxisWrist } from "./prepareAxisWrist";

/** Preserve the entered roll whenever possible. For an unkeyed shaft, try
 * the other principal directions and their bisectors once at arrival. The
 * chosen turn stays part of the attachment for the entire moving goal.
 * Returns undefined when no candidate roll satisfies `accepts`. */
export function selectAxisWrist(
  material: Frame,
  entry: Frame,
  first: (placed: Frame) => Frame,
  goal: Frame,
  accepts: (wrist: Frame) => boolean,
): ((placed: Frame) => Frame) | undefined {
  if (accepts(first(goal))) return first;
  for (const roll of [90, -90, 180, 45, -45, 135, -135]) {
    const candidate = prepareAxisWrist(material, entry, undefined, roll);
    if (accepts(candidate(goal))) return candidate;
  }
  return undefined;
}
