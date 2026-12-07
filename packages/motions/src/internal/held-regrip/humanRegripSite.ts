import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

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
    throw new AutoMovieMotionHumanRefusal({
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
