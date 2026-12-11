import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/**
 * A site of the prop, refused with the sites it has when absent.
 */
export function humanRegripSite(
  prop: IAutoMovieMotionHumanProp,
  id: string,
): IAutoMovieAffordance {
  const found: IAutoMovieAffordance | undefined = (prop.affordances ?? []).find(
    (a: IAutoMovieAffordance): boolean => a.id === id,
  );
  if (found === undefined)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "move",
      value: id,
      feasible: {
        kind: "alternatives",
        values: (prop.affordances ?? []).map(
          (a: IAutoMovieAffordance): string => a.id,
        ),
      },
      reason: `${prop.subject} has no site ${id}`,
      fix: "name a site the prop declares",
    });
  return found;
}
