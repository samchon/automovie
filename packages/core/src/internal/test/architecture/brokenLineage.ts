import type { IAutoMovieDesignLineage } from "@automovie/interface";
import { renovationLineage } from "../engine/renovationLineage";

/**
 * Apply the caller's mutation once to a fresh renovation lineage.
 *
 * Each call constructs its own fixture before invoking the edit. Consumers may
 * change one field, coordinate several fields for a positive control, or
 * permute several arrays; this helper neither limits the edit nor validates its
 * result.
 *
 * @param edit Mutation invoked once with the new fixture.
 * @returns The edited fixture, without cloning it again or validating it.
 */
export function brokenLineage(
  edit: (draft: IAutoMovieDesignLineage) => void,
): IAutoMovieDesignLineage {
  const lineage: IAutoMovieDesignLineage = renovationLineage();
  edit(lineage);
  return lineage;
}
