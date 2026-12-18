import type {
  IAutoMovieAffordance,
  IAutoMovieConstraintViolation,
} from "@automovie/interface";

import { validateAffordanceArticulation } from "../model-validation/validateAffordanceArticulation";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import type { IModelContext } from "./IModelContext";
import { attemptModel } from "./attemptModel";

/**
 * Refuse what Core's model validation refuses of a model's joints, so that every
 * compiled model is a valid one, and a seat's rest or hold that names no joint
 * or site.
 *
 * @param parts The published part ids.
 */
export function checkModelReferences(
  context: IModelContext,
  affordances: readonly IAutoMovieAffordance[],
  parts: ReadonlySet<string>,
): void {
  const ids: Set<string> = new Set(
    affordances.map(({ id }: IAutoMovieAffordance): string => id),
  );
  for (const affordance of affordances)
    attemptModel(context, "affordance", affordance.id, null, (): void => {
      for (const field of ["footrests", "handholds"] as const)
        for (const id of Object.values(affordance[field] ?? {}))
          if (!ids.has(id))
            throw new Error(
              `its ${field} names "${id}"; the joints and sites are ${[...ids].join(", ")}`,
            );
    });
  const collector: AutoMovieCoreViolationCollector =
    new AutoMovieCoreViolationCollector();
  validateAffordanceArticulation(affordances, parts, "", collector);
  for (const violation of collector.items)
    attemptModel(
      context,
      "articulation",
      ownerOf(affordances, violation).id,
      violation.value,
      (): void => {
        throw new Error(violation.expected);
      },
    );
}

/** The entry a violation's path, `[i].field`, starts with. */
function ownerOf(
  affordances: readonly IAutoMovieAffordance[],
  { path }: IAutoMovieConstraintViolation,
): IAutoMovieAffordance {
  return affordances[Number.parseInt(path.slice(1), 10)]!;
}
