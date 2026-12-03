import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Bind the world-space bed position and normalized launch axis of one emitter. */
export function prepareFluidSprayEmitter(
  domain: IAutoMovieFluidDomain,
  spray: IAutoMovieFluidSpray,
): IPreparedFluidSprayEmitter {
  const { columns, cellX, cellZ, origin }: IAutoMovieFluidDomain["grid"] =
    domain.grid;
  const { column, row, direction }: IAutoMovieFluidSpray = spray;
  const cell: number = row * columns + column;
  const length: number = AutoMovieEngineVector3.length(direction);
  return {
    spray,
    cell,
    x: origin.x + (column + 0.5) * cellX,
    bedY: origin.y + domain.bed[cell]!,
    z: origin.z + (row + 0.5) * cellZ,
    axis: {
      x: direction.x / length,
      y: direction.y / length,
      z: direction.z / length,
    },
    halfGravity: 0.5 * domain.solver.gravity,
  };
}

/** Fixed nozzle and launch inputs shared by reads of one emitter. */
interface IPreparedFluidSprayEmitter {
  readonly spray: IAutoMovieFluidSpray;
  readonly cell: number;
  readonly x: number;
  readonly bedY: number;
  readonly z: number;
  readonly axis: IAutoMovieVector3;
  readonly halfGravity: number;
}
