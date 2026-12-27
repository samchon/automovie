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

/**
 * Kinetic-energy RMS speed of a whole staged body, metres per second: `sqrt(2 E / M)`.
 *
 * Each link contributes `m |v_cm|^2 + w . I w` in its local inertia frame by Koenig's theorem,
 * so speed is mass-weighted rather than joint-count-weighted. Returns `null` when the sample
 * lacks velocities, any link lacks mass properties or total mass is not positive.
 *
 * @param linksById Declared links by id, where a caller asks for many samples of one rig.
 *   Absent, they are indexed here.
 */
export function bodySpeed(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
  sample: Pick<IAutoMovieStagedSamplePresent, "frames" | "velocities">,
  linksById: ReadonlyMap<string, IAutoMovieRigLink> = new Map(
    rig.rig.links.map((link): readonly [string, IAutoMovieRigLink] => [link.id, link]),
  ),
): number | null {
  const { velocities } = sample;
  if (!velocities) return null;
  let energy: number = 0;
  let total: number = 0;
  for (const [i, { id }] of rig.links.entries()) {
    const mass: IAutoMovieRigMass | null = linksById.get(id)!.mass;
    if (!mass) return null;
    const { rotation }: IAutoMovieRigidTransform = linkFrame(sample, i);
    const inverse: IAutoMovieRigidTransform["rotation"] =
      AutoMovieGeometryQuaternion.inverse(rotation);
    const at: number = 6 * i;
    const own = (offset: number, scale: number): IAutoMovieVector3 =>
      AutoMovieGeometryQuaternion.rotateVector(inverse, {
        x: velocities[at + offset]! * scale,
        y: velocities[at + offset + 1]! * scale,
        z: velocities[at + offset + 2]! * scale,
      });
    // Both velocities in the axes of the link, in which its inertia is stated.
    const v: IAutoMovieVector3 = own(0, 1);
    const w: IAutoMovieVector3 = own(3, Math.PI / 180);
    const { centre: c, moments, products } = mass;
    const x: number = v.x + w.y * c.z - w.z * c.y;
    const y: number = v.y + w.z * c.x - w.x * c.z;
    const z: number = v.z + w.x * c.y - w.y * c.x;
    energy +=
      mass.mass * (x * x + y * y + z * z) +
      moments.x * (w.x * w.x) +
      moments.y * (w.y * w.y) +
      moments.z * (w.z * w.z) +
      2 *
        (products.x * w.y * w.z +
          products.y * w.z * w.x +
          products.z * w.x * w.y);
    total += mass.mass;
  }
  return total > 0 ? Math.sqrt(Math.max(0, energy / total)) : null;
}
