import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import type { ITableDraw } from "./ITableDraw";
import { TABLE_BANDS } from "./TABLE_BANDS";
import { TABLE_SIZES } from "./TABLE_SIZES";
import { TABLE_UNITS } from "./TABLE_UNITS";

/** Admit the selected bands before applying the size's catalogue figures. */
export function drawTableArchetype(
  params: ITableDraw["fields"],
  seed: number | undefined,
  prior?: ITableDraw,
): AutoMovieArchetype.IAdmission<ITableDraw> {
  // Direct construction retains the original access order. Only captured
  // edits may reuse fields from the same table kind and per-axis seed stream.
  const previous: ITableDraw | undefined =
    prior !== undefined && Object.is(seed, prior.seed) && prior.kind === params.kind
      ? prior
      : undefined;
  let fixed: Partial<Record<AutoMovieArchetypeTable.Dimension, number | undefined>> = params;
  if (previous !== undefined) {
    const source: ITableDraw["fields"] = previous.fields;
    if (
      source.size === params.size &&
      Object.is(params.height, source.height) &&
      Object.is(params.length, source.length) &&
      Object.is(params.depth, source.depth) &&
      Object.is(params.mass, source.mass)
    )
      return { success: true, value: previous };
    // A catalogue figure is never a fixed override. A retained band draw
    // supplies its original scalar and the draw session records the same band.
    const bands: typeof TABLE_BANDS[typeof previous.kind] = TABLE_BANDS[previous.kind];
    fixed = {};
    for (const axis of ["height", "length", "depth", "mass"] as const)
      fixed[axis] =
        Object.hasOwn(bands, axis) &&
        source.size === params.size &&
        !Object.hasOwn(previous.figures, axis) &&
        source[axis] === undefined &&
        params[axis] === undefined
          ? previous[axis]
          : params[axis];
  }
  const errors: IAutoMovieArchetypeError[] = [];
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTable.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTable.Dimension>(
      "table",
      TABLE_UNITS,
      seed,
      fixed,
      errors,
    );
  const kind: AutoMovieArchetypeTable.Kind = params.kind;
  if (!Object.hasOwn(TABLE_BANDS, kind))
    return refuseArchetypeVariant(draw.archetype, "kind", kind, TABLE_BANDS);
  const d: Partial<Record<AutoMovieArchetypeTable.Dimension, number>> =
    draw.dimensions(TABLE_BANDS[kind], TABLE_BANDS);
  // A service counter's length and a pupil desk's height are one of the sizes their sheets list, never a value between two.
  const size: ReturnType<typeof draw.model<AutoMovieArchetypeTable.Size>> = draw.model<AutoMovieArchetypeTable.Size>(
    "size",
    previous !== undefined && previous.fields.size === params.size
      ? previous.size
      : params.size,
    TABLE_SIZES[kind],
  );
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const sized: Partial<Record<AutoMovieArchetypeTable.Dimension, number>> = {
    ...d,
    ...size.figures,
  };
  return {
    success: true,
    value: {
      seed,
      fields: params,
      kind,
      size: size.name,
      figures: size.figures,
      draw,
      height: sized.height!,
      length: sized.length!,
      depth: sized.depth!,
      mass: sized.mass!,
    },
  };
}
