import { AutoMovieCorePhysics } from "@automovie/core";
import type { IAutoMoviePhysicalShapePairContact } from "@automovie/interface";

import type { IAssemblyContactEvidence } from "./IAssemblyContactEvidence";
import type { IAssemblyContactPlaced } from "./IAssemblyContactPlaced";

/**
 * Measure every explicitly declared pair, even when box separation would
 * suffice for rejection. A box gap is not a surface distance or witness.
 */
export function measureAssemblyContact(
  a: IAssemblyContactPlaced,
  b: IAssemblyContactPlaced,
): IAssemblyContactEvidence | undefined {
  const gap: number = Math.max(
    a.bounds.min.x - b.bounds.max.x,
    b.bounds.min.x - a.bounds.max.x,
    a.bounds.min.y - b.bounds.max.y,
    b.bounds.min.y - a.bounds.max.y,
    a.bounds.min.z - b.bounds.max.z,
    b.bounds.min.z - a.bounds.max.z,
  );
  if (!Number.isFinite(gap)) return undefined;
  // Each represented endpoint has a spacing at most epsilon times its
  // magnitude. Flag residuals at this scale, never round them into contact.
  function spacing({ bounds: { min, max } }: IAssemblyContactPlaced): number {
    return Math.max(Number.MIN_VALUE, Number.EPSILON * Math.max(
      -min.x, -min.y, -min.z, max.x, max.y, max.z,
    ));
  }
  const contact: IAutoMoviePhysicalShapePairContact = AutoMovieCorePhysics.readShapePairContact(
    a.kernel.contact,
    b.kernel.contact,
    a.pose,
    b.pose,
    [a.bounds, b.bounds],
  );
  const { normal, pointA, pointB, distance } = contact;
  if (![distance, normal.x, normal.y, normal.z, pointA.x, pointA.y, pointA.z,
    pointB.x, pointB.y, pointB.z].every(Number.isFinite)) return undefined;
  return {
    contact,
    gap,
    resolution: spacing(a) + spacing(b),
    features: [
      a.kernel.feature(a.pose, normal),
      b.kernel.feature(b.pose, { x: -normal.x, y: -normal.y, z: -normal.z }),
    ],
  };
}
