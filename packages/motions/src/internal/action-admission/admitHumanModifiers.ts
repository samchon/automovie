import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";
import { partName } from "../action-preparation/partName";

/**
 * Refuse a modifier named as an earlier one of the motion.
 * Parameter parts: The base and the parts, in order.
 * Returns: The admitted modifier names, in order.
 */
export function admitHumanModifiers(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): readonly string[] {
  const names: string[] = [];
  parts.forEach(
    (part: IAutoMovieMotionHumanPreparedPart, i: number): void =>
      (part.modifiers ?? []).forEach((name: string, j: number): void => {
        if (names.includes(name))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `${partName(i)}.modifiers[${j}].name`,
            value: name,
            reason: `an earlier modifier of the act is named "${name}" too`,
            fix: "give each modifier of the act its own name",
          });
        names.push(name);
      }),
  );
  return names;
}
