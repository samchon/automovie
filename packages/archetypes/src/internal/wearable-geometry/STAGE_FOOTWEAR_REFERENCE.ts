import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { STAGE_FOOTWEAR_HEEL_SEAT } from "./STAGE_FOOTWEAR_HEEL_SEAT";

const EVERY = {
  heelSeat: STAGE_FOOTWEAR_HEEL_SEAT,
  pullRise: 0.07,
  pullBack: 0.017,
  pullSpan: 0.06,
  pullDiameter: 0.026,
  stayDiameter: 0.012,
} as const;

/** What each form measures where its author says nothing, metres; all authored. */
export const STAGE_FOOTWEAR_REFERENCE = {
  shoe: { ...EVERY, wall: 0.012, soleThickness: 0.012 },
  sock: { ...EVERY, wall: 0.004, soleThickness: 0.004 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeStageFootwear.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeStageFootwear.Dimension, number>>>
  >
>;
