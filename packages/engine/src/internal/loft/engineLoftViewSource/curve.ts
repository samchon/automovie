import type {
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { create } from "../../curve/engineViewOutline/create";

/** Admit one outline curve, attaching its source identity to a failure. */
export function curve(
  outline: IAutoMovieViewPart.IOutline,
  ends: IAutoMovieViewOutline.IEnds,
  name: string,
  errors: IAutoMovieViewOutline.IError[],
  path: string = "$input",
): IAutoMovieViewOutline.IOutline | null {
  const result: IAutoMovieViewOutline.IResult = create(outline, ends);
  if (!result.success) {
    for (const error of result.errors)
      errors.push({
        ...error,
        path: error.path === "$input.ends" && path !== "$input"
          ? "$input.pole"
          : `${path}${error.path.slice("$input".length)}`,
        reason: `${name}: ${error.reason}`,
      });
    return null;
  }
  return result.value;
}
