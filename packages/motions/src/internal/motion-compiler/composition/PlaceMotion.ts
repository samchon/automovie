import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBinding } from "@automovie/interface";

import type { placeHumanActionResult } from "../../action-preparation/placeHumanActionResult";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind only the publication options consumed by this placement. */
export type PlaceMotion<K extends "family" | "decisive" | "yields" = never> = (
  context: IAutoMovieMotionHumanActionContext,
  source: Parameters<typeof placeHumanActionResult>[0],
  binding?: Pick<IAutoMovieMotionHumanBinding, K | "interrupts"> &
    Partial<Record<Exclude<"family" | "decisive" | "yields", K>, never>>,
) => ReturnType<IHumanCompositionPlan<string, never>["prepare"]>;
