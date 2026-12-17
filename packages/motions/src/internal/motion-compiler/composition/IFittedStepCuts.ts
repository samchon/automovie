import type { IAutoMovieMotionHumanBinding } from "@automovie/interface";

import type { IFittedStepRequests } from "./IFittedStepRequests";

/** A source may supply its own publication policy or own only its yields. */
export type IFittedStepCuts<Kind extends keyof IFittedStepRequests> =
  Kind extends "fall" | "stanceDuration" | "drivenRide" | "catch" | "typing" | "immersed" | "barSwing"
    ? Partial<Record<"interrupts" | "yields" | "balance", never>>
    : Kind extends "support"
      ? Pick<IAutoMovieMotionHumanBinding, "interrupts" | "balance"> & { readonly yields?: never }
      : Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">;
