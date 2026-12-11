import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { AutoMovieArchetypeStageWorm } from "../../props/AutoMovieArchetypeStageWorm";
import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";

import { buildWormFieldImplement } from "./buildWormFieldImplement";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

/** Inert worm display prop with a shaft hold and an end marker. */
export function createStageWormArchetype(
  params: Pick<
    ILongImplementDrawParams,
    "id" | "length" | "shaftDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageWorm.Affordance,
  AutoMovieArchetypeStageWorm.Dimension
> {
  const admitted = prepareLongImplementDraw<"worm", AutoMovieArchetypeStageWorm.Affordance>(
    "worm",
    params,
    seed,
  );
  if (!admitted.success) return { ...admitted, value: null };
  const { builder, d } = requireStockArchetype(admitted);
  buildWormFieldImplement(builder, d.length, d.shaftDiameter / 2, d.mass);
  return { success: true, value: builder.build(d.mass) };
}
