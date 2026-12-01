import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse two parts that record different tools, since an act wields one.
 */
export function admitHumanTools(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  const first: IAutoMovieMotionHumanPreparedPart | undefined = parts.find(
    (part: IAutoMovieMotionHumanPreparedPart): boolean =>
      part.wields !== undefined,
  );
  const tool: string | undefined = JSON.stringify(first?.wields);
  parts.forEach((part: IAutoMovieMotionHumanPreparedPart, i: number): void => {
    if (part.wields !== undefined && JSON.stringify(part.wields) !== tool)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: i === 0 ? "base.wields" : `parts[${i - 1}].wields`,
        value: part.wields,
        feasible: { kind: "alternatives", values: [first!.wields!.prop] },
        reason: `two parts of the motion wield ${first!.wields!.prop} and ${part.wields.prop}`,
        fix: "wield one tool in a motion",
      });
  });
}
