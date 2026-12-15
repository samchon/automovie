import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeGlove } from "../../sport/equipment/AutoMovieArchetypeGlove";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { GLOVE_BANDS } from "./GLOVE_BANDS";
import { GLOVE_THICKNESS } from "./GLOVE_THICKNESS";
import { GLOVE_UNITS } from "./GLOVE_UNITS";

/** A baseball glove: a fielder's glove or a catcher's mitt. */
export function createGloveArchetype(
  params: AutoMovieArchetypeGlove.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeGlove.Affordance,
  AutoMovieArchetypeGlove.Dimension
> {
  const errors: IAutoMovieArchetypeError[] = [];
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGlove.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGlove.Dimension>(
      "glove",
      GLOVE_UNITS,
      seed,
      params,
      errors,
    );
  const kind: AutoMovieArchetypeGlove.Kind = params.kind;
  if (!Object.hasOwn(GLOVE_BANDS, kind))
    return refuseArchetypeVariant(draw.archetype, "kind", kind, GLOVE_BANDS);
  const d: Record<AutoMovieArchetypeGlove.Dimension, number> =
    draw.dimensions(GLOVE_BANDS[kind]);
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeGlove.Affordance,
    AutoMovieArchetypeGlove.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "leather",
    id: params.id,
    name: kind === "fielder" ? "fielder's glove" : "catcher's mitt",
    draw,
  });
  const thick: number = GLOVE_THICKNESS[kind];
  builder.box(
    "glove",
    AutoMovieCoreVector3.create(d.width, thick, d.length),
    AutoMovieCoreVector3.create(0, thick / 2, 0),
    { color: "#8b4513" },
  );
  builder.affordance({
    id: "hand",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, thick / 2, -d.length / 2),
      AutoMovieCoreVector3.create(0, 0, -1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "pocket",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, thick, 0),
    ),
    extent: null,
    width: d.width / 2,
    depth: d.length / 3,
  });
  return { success: true, value: builder.build(d.mass) };
}
