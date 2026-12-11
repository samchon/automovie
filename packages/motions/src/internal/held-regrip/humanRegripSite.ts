import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
} from "@automovie/interface";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";


/**
 * A site of the prop, refused with the sites it has when absent.
 */
export function humanRegripSite(
  prop: IAutoMovieMotionHumanProp,
  id: string,
): IAutoMovieAffordance {
  return requireHumanValidation(readHumanRegripSite(prop, id));
}

/** Read the specified regrip site or its authored alternatives. */
export function readHumanRegripSite(
  prop: IAutoMovieMotionHumanProp,
  id: string,
  filmTime?: number,
): IAutoMovieResult<IAutoMovieAffordance, IAutoMovieMotionError, null> {
  const found: IAutoMovieAffordance | undefined = (prop.affordances ?? []).find(
    (a: IAutoMovieAffordance): boolean => a.id === id,
  );
  if (found === undefined)
    return refuseHumanMotion({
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
    }, filmTime);
  return { success: true, value: found };
}
