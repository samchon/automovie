import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";

import { textsOf } from "./textsOf";

/**
 * Prepare to list the links and joints of a rig whose id a staging states anywhere outside of its rigs, in
 * the order of the alphabet. The staging is walked through once for all its rigs.
 *
 * A link of another body that has the same id counts too. It then stays without need, and nothing
 * else changes.
 */
export function namedParts(
  { bodies, ...rest }: IAutoMovieStaging,
): (rig: Pick<IAutoMovieRig, "links" | "joints">) => readonly string[] {
  const texts: ReadonlySet<string> = textsOf([
    rest,
    bodies.map((body) => (body.rig.type === "rig"
      ? { ...body, rig: null }
      : body)),
  ]);
  return ({ links, joints = [] }) => {
    const found = new Set<string>();
    for (const { id } of links) if (texts.has(id)) found.add(id);
    for (const { id } of joints) if (texts.has(id)) found.add(id);
    return [...found].sort(AutoMovieGeometryText.compareCodeUnits);
  };
}
