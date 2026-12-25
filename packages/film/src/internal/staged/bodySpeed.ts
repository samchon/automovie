import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
  IAutoMovieStagedSamplePresent,
  IAutoMovieVector3,
} from "@automovie/interface";

import { linkFrame } from "./linkFrame";

const LINK_MAPS: WeakMap<
  readonly IAutoMovieRigLink[],
  Map<string, IAutoMovieRigLink>
> = new WeakMap();

/**
 * Speed of a whole body, metres per second: the root of twice its kinetic energy
 * over its mass.
 *
 * Each link gives `m |v|^2 + w . I w` with the velocity of its centre of mass and
 * its turning velocity (Koenig's theorem). So a light tip that trembles counts by
 * its mass, and no link counts more because it has many joints.
 *
 * @returns Null when the sample has no rates or a link does not state its mass.
 */
export function bodySpeed(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
  sample: Pick<IAutoMovieStagedSamplePresent, "frames" | "velocities">,
): number | null {
  const { velocities } = sample;
  if (!velocities) return null;
  let linksById: Map<string, IAutoMovieRigLink> | undefined = LINK_MAPS.get(
    rig.rig.links,
  );
  if (linksById === undefined) {
    linksById = new Map();
    for (const declared of rig.rig.links) linksById.set(declared.id, declared);
    LINK_MAPS.set(rig.rig.links, linksById);
  }
  let energy: number = 0;
  let total: number = 0;
  for (const [i, { id }] of rig.links.entries()) {
    const link: IAutoMovieRigLink = linksById.get(id)!;
    const mass: IAutoMovieRigMass | null = link.mass;
    if (!mass) return null;
    const { rotation }: IAutoMovieRigidTransform = linkFrame(sample, i);
    const inverse: IAutoMovieRigidTransform["rotation"] = AutoMovieGeometryQuaternion.inverse(
      rotation,
    );
    const at: number = 6 * i;
    function own(offset: number, scale: number): IAutoMovieVector3 {
      return AutoMovieGeometryQuaternion.rotateVector(inverse, {
        x: velocities![at + offset]! * scale,
        y: velocities![at + offset + 1]! * scale,
        z: velocities![at + offset + 2]! * scale,
      });
    }
    // Both velocities in the axes of the link, in which its inertia is stated.
    const v: IAutoMovieVector3 = own(0, 1);
    const w: IAutoMovieVector3 = own(3, Math.PI / 180);
    const { centre: c, moments, products } = mass;
    energy += mass.mass * (
      (v.x + w.y * c.z -
        w.z * c.y) ** 2 +
        (v.y + w.z * c.x -
        w.x * c.z) ** 2 +
        (v.z + w.x * c.y -
        w.y * c.x) ** 2
    ) + moments.x * w.x ** 2 + moments.y * w.y ** 2 + moments.z * w.z ** 2 +
      2 * (products.x * w.y * w.z +
        products.y * w.z * w.x +
        products.z * w.x * w.y);
    total += mass.mass;
  }
  return total > 0 ? Math.sqrt(Math.max(0, energy / total)) : null;
}
