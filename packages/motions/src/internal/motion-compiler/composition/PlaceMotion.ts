import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { placeHumanActionResult } from "../../action-preparation/placeHumanActionResult";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import type { IMotionPlacementBinding } from "./IMotionPlacementBinding";

/** Bind only the publication options consumed by this placement. */
export type PlaceMotion<K extends "family" | "decisive" | "yields" = never> = (
  context: IAutoMovieMotionHumanActionContext,
  source: Parameters<typeof placeHumanActionResult>[0],
  binding?: IMotionPlacementBinding & Partial<Record<
    Exclude<"family" | "decisive" | "yields", K> | ("family" extends K ? "event" | "balance" : "project"),
    never
  >>,
) => ReturnType<IHumanCompositionPlan<string, never>["prepare"]>;
