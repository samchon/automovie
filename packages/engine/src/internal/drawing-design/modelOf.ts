import type {
  IAutoMovieDrawingDesignIndex,
  IAutoMovieModel,
} from "@automovie/interface";

export function modelOf(
  design: IAutoMovieDrawingDesignIndex,
  id: string,
): IAutoMovieModel | undefined {
  return design.models.find(
    (model: IAutoMovieModel): boolean => model.id === id,
  );
}
