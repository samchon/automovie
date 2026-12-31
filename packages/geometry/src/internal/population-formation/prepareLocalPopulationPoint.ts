import type {
  IAutoMoviePopulationBlock,
  IAutoMoviePopulationLayout,
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as AutoMovieGeometrySurfaceGroundOperations from "../../operations/AutoMovieGeometrySurfaceGroundOperations";
import type { IPopulationPreparedLayouts } from "./IPopulationPreparedLayouts";
import type { PopulationPointReader } from "./PopulationPointReader";
import { prepareLayoutPoint } from "./prepareLayoutPoint";
import { preparePopulationFrame } from "./preparePopulationFrame";

/**
 * Prepare the places of a layout in the frame of the population: turned and
 * moved where a block states it, and raised by the ground rule of a scatter.
 */
export function prepareLocalPopulationPoint(
  population: IAutoMoviePopulationPlacement,
  layout: IAutoMoviePopulationLayout,
  block?: Pick<IAutoMoviePopulationBlock, "offset" | "facing">,
  prepared?: IPopulationPreparedLayouts,
  planOnly: boolean = false,
): PopulationPointReader {
  const point: PopulationPointReader = prepareLayoutPoint(
    population,
    layout,
    prepared,
  );
  const rule = !planOnly && layout.kind === "scatter" ? layout.ground : undefined;
  const height = rule === undefined
    ? undefined
    : prepared?.height(rule) ??
      AutoMovieGeometrySurfaceGroundOperations.prepareSurfaceGround({ height: rule });
  if (block === undefined && height === undefined) return point;
  const { world: inPopulation } = preparePopulationFrame({
    anchor: { x: block?.offset?.x ?? 0, y: 0, z: block?.offset?.z ?? 0 },
    facingDeg: block?.facing ?? 0,
  });
  if (height === undefined)
    return (slot, ratios): IAutoMovieVector3 | null => {
      const own: IAutoMovieVector3 | null = point(slot, ratios);
      return own === null ? null : inPopulation(own);
    };
  const { world: inWorld } = prepared?.frame ?? preparePopulationFrame(population);
  return (slot, ratios): IAutoMovieVector3 | null => {
    const own: IAutoMovieVector3 | null = point(slot, ratios);
    if (own === null) return null;
    const at: IAutoMovieVector3 = inPopulation(own);
    const { x, z } = inWorld(at);
    return { ...at, y: at.y + height(x, z) };
  };
}
