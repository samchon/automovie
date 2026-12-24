import type { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type { IAutoMovieGeometryError } from "@automovie/interface";

import { humanResultFailure } from "../result/humanResultFailure";

/**
 * Name what a placed skin does not meet of its strain.
 *
 * @param part The body or the piece whose skin was placed.
 * @param miss What the placement left over.
 * @returns One warning, because the skin is drawn all the same.
 */
export function nameHumanSkinMiss(
  part: string,
  miss: AutoMovieGeometryImplicitSkinning.IMiss,
): IAutoMovieGeometryError {
  const { load, stretched, leaned, flat }: AutoMovieGeometryImplicitSkinning.IMiss = miss;
  const left: string[] = [];
  if (load > 0)
    left.push(`${(100 * load).toFixed(1)} percent of the load of its shape is left over`);
  if (stretched) left.push("a triangle is longer than its strain allows");
  if (leaned) left.push("a triangle leans further than it may");
  if (flat > 0) left.push(`the joints press ${flat} of its vertices flat`);
  const [finding] = humanResultFailure(
    `The skin of "${part}" is drawn as near as it could be solved: ${left.join(", ")}.`,
    `$skin.${part}`,
    miss,
    "a pose that the strain of the skin allows",
    "surface",
  ).errors;
  return { ...finding!, severity: "warning" };
}
