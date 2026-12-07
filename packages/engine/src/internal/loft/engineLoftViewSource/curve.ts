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
  diagnostics: IAutoMovieViewOutline.IFailure[],
): IAutoMovieViewOutline.IOutline | null {
  const result: IAutoMovieViewOutline.IResult = create(outline, ends);
  if (!result.success) {
    diagnostics.push({
      contract: result.contract,
      detail: `${name}: ${result.detail}`,
    });
    return null;
  }
  return result.value;
}
