import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetypeClimbingHold } from "../../architecture/structure/AutoMovieArchetypeClimbingHold";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { CLIMBING_HOLD_BANDS } from "./CLIMBING_HOLD_BANDS";
import { CLIMBING_HOLD_UNITS } from "./CLIMBING_HOLD_UNITS";

/** A wall-mounted climbing ledge with a lip grip and a separate flat toe patch. */
export function createClimbingHoldArchetype(
  params: AutoMovieArchetypeClimbingHold.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeClimbingHold.Affordance,
  AutoMovieArchetypeClimbingHold.Dimension
> {
  const errors: IAutoMovieArchetypeError[] = [];
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeClimbingHold.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "climbingHold",
      CLIMBING_HOLD_UNITS,
      seed,
      params,
      errors,
    );
  const {
    width,
    rise,
    depth,
    mass,
  }: Record<AutoMovieArchetypeClimbingHold.Dimension, number> =
    draw.dimensions(CLIMBING_HOLD_BANDS);
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeClimbingHold.Affordance,
    AutoMovieArchetypeClimbingHold.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: "climbing hold",
    material: "composite",
    acoustic: "plastic",
    draw,
  });
  builder.box(
    "ledge",
    AutoMovieCoreVector3.create(width, rise, depth),
    AutoMovieCoreVector3.create(0, rise / 2, depth / 2),
    { color: "#1a8a86" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, rise, depth),
      AutoMovieCoreVector3.create(0, 0, 1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    length: width,
    grip: "hook",
  });
  builder.affordance({
    id: "toe",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, rise, depth / 2),
    ),
    extent: null,
    width,
    depth,
  });
  return { success: true, value: builder.build(mass) };
}
