import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
  IAutoMovieStagedBound,
} from "@automovie/interface";

/**
 * Speed that `bodySpeed` does not exceed over the interval of the bounds.
 *
 * The centre of mass of a link is no faster than its origin and the turn times the
 * distance between both. A body whose masses are not all known is no faster as a
 * whole than its fastest link, whatever they are.
 *
 * @param bounds Those of the body's links. Infinity follows when one is missing.
 */
export function bodySpeedBound(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
  bounds: readonly Pick<IAutoMovieStagedBound, "link" | "speed" | "turn">[],
): number {
  let energy: number = 0;
  let total: number = 0;
  let fastest: number = 0;
  let known: boolean = true;
  for (const [i, { id }] of rig.links.entries()) {
    const bound: Pick<IAutoMovieStagedBound, "link" | "speed" | "turn"> | undefined = bounds.find(
      ({ link }): boolean => link === i,
    );
    if (!bound) return Infinity;
    fastest = Math.max(fastest, bound.speed);
    const link: IAutoMovieRigLink = rig.rig.links.find(
      (declared): boolean => declared.id === id,
    )!;
    const mass: IAutoMovieRigMass | null = link.mass;
    if (!mass) {
      known = false;
      continue;
    }
    const turn: number = AutoMovieGeometryMath.radians(bound.turn);
    const { centre: c, moments: m } = mass;
    // No principal moment exceeds the sum of all three.
    energy +=
      mass.mass * (bound.speed +
      turn * Math.hypot(c.x, c.y, c.z)) ** 2 + (m.x +
      m.y +
      m.z) * turn ** 2;
    total += mass.mass;
  }
  return known && total > 0 ? Math.sqrt(energy / total) : fastest;
}
