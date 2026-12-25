import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";

const EVERY = {
  // Ahead of the heel wall's inner face: the wear socket and the heel
  // counter's side grips sit on this line.
  heelSeat: 0.015,
  pullRise: 0.07,
  pullBack: 0.017,
  pullSpan: 0.06,
  pullDiameter: 0.026,
  stayDiameter: 0.012,
} as const;

/** What each form measures where its author says nothing, metres; all estimates. */
export const STAGE_FOOTWEAR_REFERENCE = {
  shoe: { ...EVERY, wall: 0.012, soleThickness: 0.012 },
  sock: { ...EVERY, wall: 0.004, soleThickness: 0.004 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeStageFootwear.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeStageFootwear.Dimension, number>>>
  >
>;
