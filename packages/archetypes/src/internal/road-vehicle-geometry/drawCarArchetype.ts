import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { CAR_BANDS } from "./CAR_BANDS";
import { CAR_MODELS } from "./CAR_MODELS";
import { CAR_RECIPE_DIMENSIONS } from "./CAR_RECIPE_DIMENSIONS";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import type { ICarDraw } from "./ICarDraw";
import type { ICreateCarFitted } from "./ICreateCarFitted";
import type { ICreateCarModel } from "./ICreateCarModel";

/**
 * Admit kind, drive, model, tyre and selected bands in the producer's order.
 * A previous seeded draw must have the same seed, kind and catalogue inputs.
 */
export function drawCarArchetype(
  params: ICarDraw["fields"],
  seed: number | undefined,
  previous?: ICarDraw,
): AutoMovieArchetype.IAdmission<ICarDraw> {
  const errors: IAutoMovieArchetypeError[] = [];
  const fixed: Partial<Record<AutoMovieArchetypeCar.Dimension, number | undefined>> =
    previous === undefined ? params : { ...params };
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>(
      "car",
      CAR_RECIPE_UNITS,
      seed,
      fixed,
      errors,
    );
  const kind: AutoMovieArchetypeCar.Kind | undefined = draw.model(
    "kind",
    params.kind,
    { sedan: {}, hatchback: {}, van: {}, pickup: {} },
  ).name;
  const drive: "left" | "right" = params.drive ?? "left";
  draw.model("drive", drive, { left: {}, right: {} });
  // One read model of the class, then one of the tyres it is offered on; its own ranges join the class's bands, and its figures are laid over the draw.
  const model: ICreateCarModel | undefined = kind === undefined
    ? undefined
    : draw.model<AutoMovieArchetypeCar.Model>(
        "model",
        previous === undefined ? params.model : previous.model,
        CAR_MODELS.figures[kind],
      );
  const fitted: ICreateCarFitted | undefined = model?.name === undefined
    ? undefined
    : draw.model<AutoMovieArchetypeCar.Tyre>(
        "tyre",
        previous === undefined ? params.tyre : previous.tyre,
        CAR_MODELS.tyres[model.name],
      );
  // Reuse only an unedited band sample after the catalogue has validated
  // author fields. Never replay an earlier override or a catalogue figure.
  if (previous !== undefined && model !== undefined && fitted !== undefined)
    for (const axis of CAR_RECIPE_DIMENSIONS)
      if (params[axis] === undefined && previous.fields[axis] === undefined && Object.hasOwn(previous.d, axis) &&
        !Object.hasOwn(model.figures, axis) && !Object.hasOwn(fitted.figures, axis))
        fixed[axis] = previous.d[axis];
  const drawn: Partial<Record<AutoMovieArchetypeCar.Dimension, number>> =
    kind === undefined
      ? {}
      : draw.dimensions(
          {
            ...CAR_BANDS[kind],
            ...(model?.name === undefined ? {} : CAR_MODELS.ranges[model.name]),
          },
          CAR_BANDS,
        );
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  if (kind === undefined || model?.name === undefined)
    throw new Error("The admitted car has no catalogue model");
  const side: number = drive === "left" ? 1 : -1;
  const d: Partial<Record<AutoMovieArchetypeCar.Dimension, number>> = {
    ...drawn,
    ...model.figures,
    ...fitted?.figures,
  };
  return {
    success: true,
    value: {
      fields: params,
      seed,
      kind,
      model: model.name,
      tyre: fitted?.name,
      side,
      draw,
      d,
    },
  };
}
