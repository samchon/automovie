import type { IAutoMovieMotionHumanBinding } from "@automovie/interface";

/** Exclude policy values supplied by the producer, even for a prebuilt binding. */
export type ActionOptions<K extends "interrupts" | "yields" = never> =
  Pick<IAutoMovieMotionHumanBinding, K> &
  Partial<Record<Exclude<"interrupts" | "yields", K>, never>>;
