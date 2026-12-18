import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import { createModelError } from "./createModelError";

/**
 * Run one operation and turn what it throws into a finding about the declared
 * entry it computes, so the other entries are still checked.
 *
 * @returns Whether it succeeded.
 */
export function attemptModel(
  context: Pick<IModelContext, "declaration" | "errors">,
  kind: IAutoMovieArchetypeError["kind"],
  axis: string,
  value: unknown,
  run: () => void,
): boolean {
  try {
    run();
    return true;
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    context.errors.push(
      createModelError({
        kind,
        archetype: context.declaration.dimensions.family,
        axis,
        value,
        reason: `"${axis}" cannot be built: ${error.message}`,
        fix: `correct the declaration of "${axis}" or the dimensions it was written from`,
      }),
    );
    return false;
  }
}
