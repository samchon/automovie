import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTrampoline } from "../../gym/AutoMovieArchetypeTrampoline";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { TRAMPOLINE_BANDS } from "./TRAMPOLINE_BANDS";
import { TRAMPOLINE_BED } from "./TRAMPOLINE_BED";
import { TRAMPOLINE_MARGIN } from "./TRAMPOLINE_MARGIN";
import { TRAMPOLINE_RAIL } from "./TRAMPOLINE_RAIL";
import { TRAMPOLINE_UNITS } from "./TRAMPOLINE_UNITS";

/** A trampoline: a sprung bed laced inside a frame on legs. */
export function createTrampolineArchetype(
  params: AutoMovieArchetypeTrampoline.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTrampoline.Affordance,
  AutoMovieArchetypeTrampoline.Dimension
> {
  const errors: IAutoMovieArchetypeError[] = [];
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTrampoline.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTrampoline.Dimension>(
      "trampoline",
      TRAMPOLINE_UNITS,
      seed,
      params,
      errors,
    );
  const d: Record<AutoMovieArchetypeTrampoline.Dimension, number> =
    draw.dimensions(TRAMPOLINE_BANDS);
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeTrampoline.Affordance,
    AutoMovieArchetypeTrampoline.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "steel",
    id: params.id,
    name: "trampoline",
    draw,
  });
  const halfX: number = d.width / 2 + TRAMPOLINE_MARGIN;
  const halfZ: number = d.length / 2 + TRAMPOLINE_MARGIN;
  builder.box(
    "bed",
    AutoMovieCoreVector3.create(d.width, TRAMPOLINE_BED, d.length),
    AutoMovieCoreVector3.create(0, d.height - TRAMPOLINE_BED / 2, 0),
    { color: "#1d1d1f" },
  );
  for (const [name, from, to] of [
    [
      "rail-left",
      AutoMovieCoreVector3.create(halfX, d.height, -halfZ),
      AutoMovieCoreVector3.create(halfX, d.height, halfZ),
    ],
    [
      "rail-right",
      AutoMovieCoreVector3.create(-halfX, d.height, -halfZ),
      AutoMovieCoreVector3.create(-halfX, d.height, halfZ),
    ],
    [
      "rail-front",
      AutoMovieCoreVector3.create(-halfX, d.height, halfZ),
      AutoMovieCoreVector3.create(halfX, d.height, halfZ),
    ],
    [
      "rail-back",
      AutoMovieCoreVector3.create(-halfX, d.height, -halfZ),
      AutoMovieCoreVector3.create(halfX, d.height, -halfZ),
    ],
  ] satisfies [string, IAutoMovieVector3, IAutoMovieVector3][])
    builder.rod(name, TRAMPOLINE_RAIL, from, to, {
      color: "#3c6fb4",
    });
  for (const [name, x, z] of [
    ["leg-1", halfX, halfZ],
    ["leg-2", -halfX, halfZ],
    ["leg-3", halfX, -halfZ],
    ["leg-4", -halfX, -halfZ],
  ] satisfies [string, number, number][])
    builder.rod(
      name,
      TRAMPOLINE_RAIL,
      AutoMovieCoreVector3.create(x, 0, z),
      AutoMovieCoreVector3.create(x, d.height, z),
      { color: "#3c6fb4" },
    );
  builder.affordance({
    id: "bed",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, d.height, 0),
    ),
    extent: null,
    width: d.width,
    depth: d.length,
  });
  return { success: true, value: builder.build(d.mass) };
}
