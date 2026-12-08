import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A placed part's centre, model metres.
 * @param parts The model's parts.
 * @param id The part id.
 * @returns The part's translation.
 * @throws {RangeError} When the part is missing or unplaced.
 */
export function centreQuadrupedLamenessArchetype(
  parts: readonly IAutoMovieModelPart[],
  id: string,
): IAutoMovieVector3 {
  const part: IAutoMovieModelPart | undefined = parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  if (part?.transform === undefined || part.transform === null)
    throw new RangeError(`The animal has no placed ${id}`);
  return part.transform.translation;
}
