import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypeBatch } from "../model-assembly/IArchetypeBatch";
import type { IArchetypeBatchResult } from "../model-assembly/IArchetypeBatchResult";
import { readArchetypeBatch } from "../model-assembly/readArchetypeBatch";
import type { ICarDraw } from "./ICarDraw";
import type { ICarSnapshot } from "./ICarSnapshot";
import { buildCarArchetype } from "./buildCarArchetype";
import { readCarOutput } from "./readCarOutput";

/**
 * Share the first required body across mass and cabin fallbacks in one call.
 * A wheel-only selection never builds a body. The caller stages a private
 * snapshot and retains only successful facts, never the publication closure.
 */
export function readCarBatch(
  snapshot: ICarSnapshot,
  fields: ICarDraw["fields"],
  demand: IArchetypeBatch<Car.Affordance>,
): IArchetypeBatchResult<Car.Affordance, Car.Dimension> {
  let body: Car.IOutputs["model"] | undefined;
  function publish(): Car.IOutputs["model"] {
    body ??= buildCarArchetype(snapshot.car, fields.id, snapshot);
    return body;
  }
  return readArchetypeBatch<Car.Affordance, Car.Dimension>({
    read<K extends keyof Car.IOutputs>(
      request: Car.IRequest<K>,
    ): AutoMovieArchetype.IAdmission<Car.IOutputs[K]> {
      return readCarOutput(snapshot, fields, request, publish);
    },
  }, "car", demand);
}
