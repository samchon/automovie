import type { AutoMovieArchetypeStageShaftProp } from "../../models/props/equipment/AutoMovieArchetypeStageShaftProp";

/**
 * The radius of each padded head and the heights its core runs between, as
 * shares of the display height. Each rounded end adds its radius, so every head
 * ends at the display height.
 */
export const STAGE_SHAFT_HEADS: Readonly<
  Record<
    AutoMovieArchetypeStageShaftProp.Kind,
    Readonly<Record<"radius" | "from" | "to", number>>
  >
> = {
  pike: { radius: 0.027, from: 0.78, to: 0.973 },
  shuo: { radius: 0.052, from: 0.68, to: 0.948 },
  halberd: { radius: 0.027, from: 0.78, to: 0.973 },
};
