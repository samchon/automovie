import { expectHumanBase } from "./expectHumanBase";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/** Admit a standing entry or an airborne entry that may land. */
export function requireStandingEntry(context: IAutoMovieMotionHumanActionContext): void {
  if (context.entry.base.kind !== "airborne") expectHumanBase(context, "standing");
}
