import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeChoppingBlock } from "../../props/equipment/AutoMovieArchetypeChoppingBlock";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { CHOPPING_BLOCK_BANDS } from "./CHOPPING_BLOCK_BANDS";
import { CHOPPING_BLOCK_UNITS } from "./CHOPPING_BLOCK_UNITS";

/** A chopping block: a sawn round standing on its end, on which logs are split. */
export function createChoppingBlockArchetype(
  params: AutoMovieArchetypeChoppingBlock.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeChoppingBlock.Affordance,
  AutoMovieArchetypeChoppingBlock.Dimension
> {
  const errors: IAutoMovieArchetypeError[] = [];
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeChoppingBlock.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "choppingBlock",
      CHOPPING_BLOCK_UNITS,
      seed,
      params,
      errors,
    );
  const d: Record<AutoMovieArchetypeChoppingBlock.Dimension, number> =
    draw.dimensions(CHOPPING_BLOCK_BANDS);
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeChoppingBlock.Affordance,
    AutoMovieArchetypeChoppingBlock.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: "a chopping block",
    material: "wood",
    draw,
  });
  builder.rod(
    "round",
    d.radius,
    AutoMovieCoreVector3.create(0, 0, 0),
    AutoMovieCoreVector3.create(0, d.height, 0),
    {
      color: "#8a6a45",
    },
  );
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, d.height, 0),
    ),
    extent: null,
    width: 2 * d.radius,
    depth: 2 * d.radius,
  });
  return { success: true, value: builder.build(d.mass) };
}
