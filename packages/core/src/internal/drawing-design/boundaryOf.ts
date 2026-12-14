import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieDrawingDesignIndex,
} from "@automovie/interface";

export function boundaryOf(
  design: IAutoMovieDrawingDesignIndex,
  id: string,
): IAutoMovieBuiltBoundary | undefined {
  return design.boundaries.find(
    (boundary: IAutoMovieBuiltBoundary): boolean => boundary.id === id,
  );
}
