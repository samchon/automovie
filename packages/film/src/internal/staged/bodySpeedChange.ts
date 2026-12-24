import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
  IAutoMovieStagedBound,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bodySpeedBound } from "./bodySpeedBound";

/**
 * How much `bodySpeed` changes at most within some seconds of the interval of the bounds.
 *
 * `bodySpeed` is a norm of the velocities of the mass, so it changes by no more than the
 * same norm of their change. The centre of mass of a link gains the acceleration of its
 * origin, that of the changing turn and the one towards the axis. Where velocities jump,
 * the mass of a link is taken to lie among its solids, whose points jump by no more than
 * `leap`.
 *
 * @param bounds Those of the body's links over one interval.
 * @param seconds Time between the two speeds that are compared.
 */
export function bodySpeedChange(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
  bounds: readonly Pick<IAutoMovieStagedBound, "link" | "turn" | "acceleration" | "spin" | "leap">[],
  seconds: number,
): number {
  return bodySpeedBound(rig, bounds.map(({ link, turn, acceleration, spin, leap }) => {
    const id: string | undefined = rig.links[link]?.id;
    const mass: IAutoMovieRigMass | null | undefined = rig.rig.links.find(
      (declared): boolean => declared.id === id,
    )?.mass;
    const { x, y, z }: IAutoMovieVector3 = mass?.centre ?? { x: 0, y: 0, z: 0 };
    const inward: number = AutoMovieGeometryMath.radians(turn) ** 2 * Math.hypot(x, y, z);
    return { link, speed: (acceleration + inward) * seconds + leap, turn: spin * seconds };
  }));
}
