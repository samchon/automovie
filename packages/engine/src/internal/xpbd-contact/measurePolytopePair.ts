import type { IAutoMoviePhysicalShapePairContact } from "@automovie/interface";

import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import type { IPhysicalShapePenetration } from "../physical-shape/penetration/IPhysicalShapePenetration";
import { physicalShapePenetration } from "../physical-shape/penetration/physicalShapePenetration";

/**
 * Two polytopes are tested by GJK and, when they overlap, measured by EPA
 * (physicalShapePenetration).
 */
export function measurePolytopePair(
  a: AutoMovieEngineXpbdCollider,
  b: AutoMovieEngineXpbdCollider,
): IAutoMoviePhysicalShapePairContact | null {
  const deep: IPhysicalShapePenetration | null =
    physicalShapePenetration(a.support(), b.support());
  return deep === null
    ? null
    : {
        distance: -deep.depth,
        normal: deep.normal,
        pointA: deep.pointA,
        pointB: deep.pointB,
      };
}
