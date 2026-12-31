import type { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type { IAutoMovieGeometryError } from "@automovie/interface";

import { humanResultFailure } from "../result/humanResultFailure";

/**
 * Name the strain, displacement and contact constraints a placed skin misses.
 *
 * @param part The body or the piece whose skin was placed.
 * @param miss What the placement left over.
 * @returns One warning, because the skin is drawn all the same.
 */
export function nameHumanSkinMiss(
  part: string,
  miss: AutoMovieGeometryImplicitSkinning.IMiss,
): IAutoMovieGeometryError {
  const { load, stretched, leaned, flat, short, dulled }: AutoMovieGeometryImplicitSkinning.IMiss = miss;
  const left: string[] = [];
  if (load > 0)
    left.push(`${(100 * load).toFixed(1)} percent of the load of its shape is left over`);
  if (stretched) left.push("a triangle is longer than its strain allows");
  if (leaned) left.push("a triangle leans further than it may");
  if (flat > 0) left.push(`the joints press ${flat} of its vertices flat`);
  if (short !== undefined && short > 0)
    left.push(Number.isFinite(short)
      ? `the greatest shortfall in a requested shift or contact push is ${1000 * short} mm`
      : "the remaining shift or contact depth could not be measured");
  if (dulled !== undefined && dulled > 0)
    left.push(`the unit normal change falls short by up to ${dulled}`);
  const [finding] = humanResultFailure(
    `The skin of "${part}" is drawn even though ${left.join(", ")}.`,
    `$skin.${part}`,
    miss,
    "a pose that meets the skin's strain, displacement and contact constraints",
    "surface",
  ).errors;
  return { ...finding!, severity: "warning" };
}
