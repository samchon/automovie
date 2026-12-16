import { prepareArchetypeReader } from "../model-assembly/prepareArchetypeReader";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_RECIPE_DIMENSIONS } from "./CAR_RECIPE_DIMENSIONS";
import type { ICarDraw } from "./ICarDraw";
import type { ICarSnapshot } from "./ICarSnapshot";
import { prepareCarSnapshot } from "./prepareCarSnapshot";
import { readCarOutput } from "./readCarOutput";

/** Reuse unchanged wheel placements and steering rows across admitted car edits. */
export function prepareCarArchetype(): Car.IReader {
  return prepareArchetypeReader<
    Car.IParams, ICarDraw["fields"], ICarSnapshot, Car.Affordance, Car.Dimension
  >(
    (params) => {
      const { kind, drive, model, tyre } = params;
      const fields: ICarDraw["fields"] = { kind, drive, model, tyre };
      for (const axis of CAR_RECIPE_DIMENSIONS) fields[axis] = params[axis];
      fields.id = params.id;
      return fields;
    },
    prepareCarSnapshot,
    readCarOutput,
  );
}
