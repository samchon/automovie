import type {
  IAutoMovieModelShapePath,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { createModelBar, type IModelBar } from "./createModelBar";
import { createModelPrimitive } from "./createModelPrimitive";

/** One round bar between every two neighbouring points. */
export function formModelPath(shape: IAutoMovieModelShapePath): IModelSolid[] {
  const { points, radius } = shape;
  return points
    .slice(shape.closed === true ? 0 : 1)
    .map((_: IAutoMovieVector3, i: number): IModelSolid => {
      const bar: IModelBar = createModelBar(
        points[i]!,
        points[(i + 1) % points.length]!,
      );
      return createModelPrimitive(
        {
          type: shape.round === true ? "capsule" : "cylinder",
          radius,
          height: bar.length,
        },
        bar.frame,
      );
    });
}
