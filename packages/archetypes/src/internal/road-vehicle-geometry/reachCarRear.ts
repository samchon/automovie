import { sum } from "../authored-measures/sum";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { larger } from "../authored-measures/larger";
import type { ICarBuild } from "./ICarBuild";
import type { ICarTraits } from "./ICarTraits";

/**
 * How far the car goes on behind its rear panel: the tail lamps' lenses, and a load
 * room's door handles with their mounts. The car's length ends there.
 */
export function reachCarRear(
  rear: ICarTraits["rear"],
  build: ICarBuild,
): IAutoMovieModelDeclaration.IExpression<never> {
  const { cargoHandle, door, lamps } = build;
  return rear === "room"
    ? larger(lamps.proud, larger(cargoHandle.depth, sum<never>(cargoHandle.standoff, door.rod)))
    : lamps.proud;
}
