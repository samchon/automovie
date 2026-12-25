import type { IAutoMovieModelSubstance } from "@automovie/interface";

/** Keep a stated material by its identifier, which may name one record only. */
export function addSubstance(
  stated: Map<string, IAutoMovieModelSubstance>, record: IAutoMovieModelSubstance,
): void {
  const found: IAutoMovieModelSubstance | undefined = stated.get(record.id);
  if (
    found !== undefined &&
    found !== record &&
    JSON.stringify(found) !== JSON.stringify(record)
  )
    throw new RangeError(`Two materials are named "${record.id}"`);
  stated.set(record.id, record);
}
