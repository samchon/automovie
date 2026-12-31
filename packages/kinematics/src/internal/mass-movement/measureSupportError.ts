import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedValues } from "./IBoundedValues";

/**
 * Measure induced horizontal line-of-action displacement error in metres using the exact
 * minimum singular value `|force.y|` of the horizontal-plane moment operator, combining
 * direct 6D wrench residuals with lever-amplified constraint violations.
 */
export function measureSupportError(
  { contacts, force, twist }: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: IAutoMovieVector3,
  length: number,
  system: IBoundedValues,
  x: ArrayLike<number>,
  px: number,
  pz: number,
  rowViolSum: number,
): number | null {
  const size = system.size;
  const fyAbs: number = Math.abs(force.y);
  if (size <= 0 || fyAbs === 0) return null;
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(force, 1 / size);
  let fx: number = 0;
  let fy: number = 0;
  let fz: number = 0;
  let mx: number = force.y * pz;
  let my: number = force.z * px - force.x * pz;
  let mz: number = -force.y * px;
  let cornerIdx: number = 0;
  for (let cIdx: number = 0; cIdx < contacts.length; ++cIdx) {
    const contact = contacts[cIdx]!;
    for (let k: number = 0; k < contact.corners.length; ++k) {
      const meta = system.corners[cornerIdx]!;
      const corner: IAutoMovieVector3 = contact.corners[k]!;
      const ax: number = corner.x - about.x;
      const ay: number = corner.y - about.y;
      const az: number = corner.z - about.z;
      let cx: number;
      let cy: number;
      let cz: number;
      if (meta.normal !== null) {
        const fn: number = x[meta.first]! * system.units[meta.first]!;
        cx = fn * meta.normal.x;
        cy = fn * meta.normal.y;
        cz = fn * meta.normal.z;
      } else {
        cx = x[meta.first]! * system.units[meta.first]!;
        cy = x[meta.first + 1]! * system.units[meta.first + 1]!;
        cz = x[meta.first + 2]! * system.units[meta.first + 2]!;
      }
      // Restoring the units of a contact force can overflow.
      if (AutoMovieGeometryMath.overflowsBinary64(cx) ||
        AutoMovieGeometryMath.overflowsBinary64(cy) ||
        AutoMovieGeometryMath.overflowsBinary64(cz)) return null;
      fx += cx;
      fy += cy;
      fz += cz;
      mx += ay * cz - az * cy;
      my += az * cx - ax * cz;
      mz += ax * cy - ay * cx;
      ++cornerIdx;
    }
  }
  const forceErr: number = AutoMovieGeometryVector3.distance({ x: fx, y: fy, z: fz }, force);
  const momentErr: number = AutoMovieGeometryVector3.distance(
    { x: mx, y: my, z: mz },
    AutoMovieGeometryVector3.scale(along, twist),
  );
  const lever: number = Math.max(length, AutoMovieGeometryMath.hypot(px, pz));
  // Dimensionless 1e-6 relative 6D force and moment equilibrium ceiling against `size` and `lever`.
  if (forceErr <= 1e-6 * size && momentErr <= 1e-6 * size * Math.max(1, lever)) {
    const error = (momentErr +
      forceErr * lever +
      rowViolSum * size * length) /
      fyAbs;
    // Dividing by a small vertical force can overflow the displacement.
    if (error >= 0 && error !== Infinity) return error;
  }
  return null;
}
