import type { IAutoMovieAffordanceArticulation } from "@automovie/interface";

/** An input that names no articulation chain, kept as a plain reference. */
export function articulationReference(
  id: string,
  travel: number,
): IAutoMovieAffordanceArticulation.IInput {
  return { success: false, kind: "reference", id, travel };
}
