import type { IAutoMovieFrameBody, IAutoMovieFrameReference } from "@automovie/interface";

import { keptFrom } from "../../../internal/statement/keptFrom";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";

/** A part of a person on what bears it, where it was at the begin. */
export function staysOn(bears: IAutoMovieFrameReference, part: string, person: string = "a"): { readonly a: IAutoMovieFrameReference; readonly b: IAutoMovieFrameBody; readonly hold: ReturnType<typeof keptFrom> } {
  return { a: bears, b: onPart(person, part), hold: keptFrom(STAGE_START) };
}
