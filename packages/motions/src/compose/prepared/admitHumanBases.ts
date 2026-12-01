import type {
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse two parts that end the motion on different bases.
 */
export function admitHumanBases(parts: readonly IAutoMovieMotionHumanPreparedPart[]): void {
  const first: IAutoMovieMotionHumanPreparedPart | undefined = parts.find(
    (part: IAutoMovieMotionHumanPreparedPart): boolean =>
      part.ends !== undefined,
  );
  const base: string | undefined = JSON.stringify(first?.ends);
  parts.forEach((part: IAutoMovieMotionHumanPreparedPart, i: number): void => {
    if (part.ends !== undefined && JSON.stringify(part.ends) !== base)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `parts[${i}].ends`,
        value: part.ends,
        reason: `two parts end the motion on different bases, ${base} and ${JSON.stringify(part.ends)}`,
        fix: "end the motion on one base, or set the body down in a motion of its own",
      });
  });
}
