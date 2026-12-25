import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";

import { textsOf } from "./textsOf";

/**
 * List the links and joints of a rig whose id a staging states anywhere outside of its rigs, in the
 * order of the alphabet.
 *
 * A link of another body that has the same id counts too. It then stays without need, and nothing
 * else changes.
 */
export function namedParts(
  { links, joints = [] }: Pick<IAutoMovieRig, "links" | "joints">,
  { bodies, ...rest }: IAutoMovieStaging,
): readonly string[] {
  const texts: ReadonlySet<string> = textsOf([
    rest,
    bodies.map((body) => (body.rig.type === "rig" ? { ...body, rig: null } : body)),
  ]);
  return [...new Set([...links, ...joints].map(({ id }) => id))]
    .filter((id) => texts.has(id))
    .sort(AutoMovieGeometryText.compareCodeUnits);
}
