import type { IAutoMovieModelPart } from "@automovie/interface";

/**
 * The part of an id, found where the halted model enters.
 * @param parts The halted model's parts.
 * @param id The part's ID.
 * @returns The part.
 * @throws {Error} For an ID no part carries.
 */
export function partEquineStanceArchetype(
  parts: readonly IAutoMovieModelPart[],
  id: string,
): IAutoMovieModelPart {
  const found: IAutoMovieModelPart | undefined = parts.find(
    (part: IAutoMovieModelPart): boolean => part.id === id,
  );
  if (found === undefined) throw new Error(`equine part ${id} is missing`);
  return found;
}
