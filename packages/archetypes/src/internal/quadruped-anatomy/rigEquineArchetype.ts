import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import { HorseRecipe } from "./HorseRecipe";

import { acrossQuadrupedBarrel } from "./acrossQuadrupedBarrel";

import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

/** The equid's joints and landmarks at rest. */
export function rigEquineArchetype(
  dimensions: Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>>,
  body: AutoMovieArchetypeQuadrupedBody.IBody = HorseRecipe.BODY,
): AutoMovieArchetypeEquine.IRig {
  const rest: AutoMovieArchetypeQuadrupedBody.IRig =
    AutoMovieArchetypeQuadrupedBody.rig(body, dimensions);
  const shoulder: IAutoMovieVector3 = rest.limbs.leftFore[0]!;
  const axis: number = rest.back - rest.barrel.halfDepth;
  const side: number = acrossQuadrupedBarrel(rest.barrel, shoulder.y - axis);
  return {
    ...rest,
    draft: AutoMovieEngineVector3.create(
      side,
      shoulder.y,
      rest.limbs.leftFore[1]!.z,
    ),
    hitch: AutoMovieEngineVector3.create(0, axis, rest.trunk / 2 - AutoMovieArchetypeEquine.SADDLE),
  };
}
