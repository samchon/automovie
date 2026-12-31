import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { FORM_SAMPLE_LIMIT } from "../part-model/FORM_SAMPLE_LIMIT";

/**
 * Prepare what is read from each solid of a part once for each array of solids that its
 * poses give.
 *
 * A part keeps what it read for as many arrays as a changing form keeps samples, beside the
 * one at rest. The least recently used goes first, and all go with the returned reader.
 *
 * @returns Takes the part's place in the drawing order and one of its arrays.
 */
export function prepareShapeReads<T>(
  read: (shape: IAutoMoviePhysicalShape) => T,
): (index: number, shapes: readonly IAutoMoviePhysicalShape[]) => readonly T[] {
  const byPart: Map<number, Map<readonly IAutoMoviePhysicalShape[], readonly T[]>> = new Map();
  return (index, shapes) => {
    let kept: Map<readonly IAutoMoviePhysicalShape[], readonly T[]> | undefined =
      byPart.get(index);
    if (kept === undefined) byPart.set(index, kept = new Map());
    const known: readonly T[] | undefined = kept.get(shapes);
    if (known !== undefined) kept.delete(shapes);
    else if (kept.size > FORM_SAMPLE_LIMIT) kept.delete(kept.keys().next().value!);
    const result: readonly T[] = known ?? shapes.map((shape) => read(shape));
    kept.set(shapes, result);
    return result;
  };
}
