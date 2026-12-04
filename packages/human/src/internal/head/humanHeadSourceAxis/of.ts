import { AutoMovieEngineViewOutline, AutoMovieEngineViewParallelAxis } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionParallelAxis, IAutoMovieViewAxis, IAutoMovieViewParallelAxis } from "@automovie/interface";

export function of(
  origin: IAutoMovieViewParallelAxis.IOrigin,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieViewAxis.IAxis {
  const declaration: IAutoMovieConstructionParallelAxis = {
    type: "parallel",
    origin: {
      x: AutoMovieEngineViewOutline.scale(origin.x, 0.001, 0.001),
      y: AutoMovieEngineViewOutline.scale(origin.y, 0.001, 0.001),
      z: AutoMovieEngineViewOutline.scale(origin.z, 0.001, 0.001),
    },
    u: { x: u[0], y: u[1], z: u[2] },
    v: { x: v[0], y: v[1], z: v[2] },
  };
  const axisResult = AutoMovieEngineViewParallelAxis.from(declaration);
  if (!axisResult.success) throw new Error(`Head source axis: ${axisResult.reason}`);
  return axisResult.value;
}
