import type {
  AutoMovieHumanoidBone,
  IAutoMovieModel,
  IAutoMovieModelColumn,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { axialBoneHeights } from "./axialBoneHeights";
import { axialPartColumn } from "./axialPartColumn";

/**
 * Measure filled rest-axis cores of the engine's tessellated primitive solids.
 */
export function modelColumns(
  model: Pick<IAutoMovieModel, "parts" | "skeleton">,
): IAutoMovieModelColumn[] {
  const heights: Map<AutoMovieHumanoidBone, number> = axialBoneHeights(
    model.skeleton,
  );
  return model.parts.flatMap(
    (part: IAutoMovieModelPart): IAutoMovieModelColumn[] => {
      const column: IAutoMovieModelColumn | null = axialPartColumn(
        part,
        heights,
      );
      return column === null ? [] : [column];
    },
  );
}
