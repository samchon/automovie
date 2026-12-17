import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { HORSE_BODY } from "./HORSE_BODY";
import { acrossQuadrupedBarrel } from "./acrossQuadrupedBarrel";
import { rigQuadrupedBodyArchetype } from "./rigQuadrupedBodyArchetype";

/** The equid's joints and landmarks at rest. */
export function rigEquineArchetype(
  dimensions: Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>>,
  body: AutoMovieArchetypeQuadrupedBody.IBody = HORSE_BODY,
): AutoMovieArchetypeEquine.IRig {
  const rest: AutoMovieArchetypeQuadrupedBody.IRig =
    rigQuadrupedBodyArchetype(body, dimensions);
  const shoulder: IAutoMovieVector3 = rest.limbs.leftFore[0]!;
  const axis: number = rest.back - rest.barrel.halfDepth;
  const side: number = acrossQuadrupedBarrel(rest.barrel, shoulder.y - axis);
  return {
    ...rest,
    draft: AutoMovieCoreVector3.create(
      side,
      shoulder.y,
      rest.limbs.leftFore[1]!.z,
    ),
    hitch: AutoMovieCoreVector3.create(
      0,
      axis,
      rest.trunk / 2 - AutoMovieArchetypeEquine.SADDLE,
    ),
  };
}
