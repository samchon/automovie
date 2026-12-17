import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarWheelFacts } from "./ICarWheelFacts";
import type { ICarWheelStation } from "./ICarWheelStation";
import { carSteeringRows } from "./carSteeringRows";

/** A steering law depends on track, wheelbase and gearing, independent of ride height. */
export function demandCarSteeringRows(
  d: ICarBodyLayout["d"],
  facts: ICarWheelFacts,
  name: ICarWheelStation["name"],
  offset: number,
): IAutoMovieAffordanceCoupling.IPoint[] {
  const prior: IAutoMovieAffordanceCoupling.IPoint[] | undefined = facts.rows?.[name];
  if (prior !== undefined) return prior;
  const rows: IAutoMovieAffordanceCoupling.IPoint[] = carSteeringRows(
    d,
    offset,
  );
  facts.rows = { ...facts.rows, [name]: rows };
  return rows;
}
