import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { AutoMovieHumanEmptyProbes } from "../../../generation/anatomy/AutoMovieHumanEmptyProbes";
import type { IHumanProbeWall } from "../../conic/empty-probe-walls/IHumanProbeWall";
import { prepareHumanProbeWall } from "../../conic/empty-probe-walls/prepareHumanProbeWall";
import { humanEmptyProbesBetweenWalls } from "./humanEmptyProbesBetweenWalls";

/**
 * The probe between two families that run side by side, at the middle of the
 * shorter one's path: the midpoint between their facing walls, where the
 * longer family's path comes nearest that station's path point.
 *
 * @param name The probe's name.
 * @param a One family.
 * @param b The other family.
 * @returns The probe, or the walls' gap and the required gap when they stand
 *   too close.
 */
export function humanEmptyProbesBetween(
  name: string,
  a: IAutoMovieHumanConicLoft.IFamily,
  b: IAutoMovieHumanConicLoft.IFamily,
): AutoMovieHumanEmptyProbes.IProbe {
  const first: IHumanProbeWall =
    prepareHumanProbeWall(a);
  return humanEmptyProbesBetweenWalls(
    name,
    first,
    a === b ? first : prepareHumanProbeWall(b),
  );
}
