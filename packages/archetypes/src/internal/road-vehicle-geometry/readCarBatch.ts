import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypeBatch } from "../model-assembly/IArchetypeBatch";
import type { IArchetypeBatchResult } from "../model-assembly/IArchetypeBatchResult";
import { readArchetypeBatch } from "../model-assembly/readArchetypeBatch";
import type { ICarDraw } from "./ICarDraw";
import type { ICarSnapshot } from "./ICarSnapshot";
import { readCarOutput } from "./readCarOutput";

/**
 * Evaluate the batch against one private candidate. A model request supplies
 * the other results through the shared batch projection.
 */
export function readCarBatch(
  snapshot: ICarSnapshot,
  fields: ICarDraw["fields"],
  demand: IArchetypeBatch<Car.Affordance>,
): IArchetypeBatchResult<Car.Affordance, Car.Dimension> {
  return readArchetypeBatch<Car.Affordance, Car.Dimension>({
    read<K extends keyof Car.IOutputs>(
      request: Car.IRequest<K>,
    ): AutoMovieArchetype.IAdmission<Car.IOutputs[K]> {
      return readCarOutput(snapshot, fields, request);
    },
  }, "car", demand);
}
