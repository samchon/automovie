import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { expectHumanBase } from "./expectHumanBase";

/** Admit a standing entry or an airborne entry that may land. */
export function requireStandingEntry(context: IAutoMovieMotionHumanActionContext): void {
  if (context.entry.base.kind !== "airborne") expectHumanBase(context, "standing");
}
