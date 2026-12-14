import type {
  IAutoMovieBuiltElement,
  IAutoMovieDrawingDesignIndex,
} from "@automovie/interface";

export function elementOf(
  design: IAutoMovieDrawingDesignIndex,
  id: string,
): IAutoMovieBuiltElement | undefined {
  return design.elements.find(
    (element: IAutoMovieBuiltElement): boolean => element.id === id,
  );
}
