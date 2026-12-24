import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { MOTORCYCLE_LEAN } from "./MOTORCYCLE_LEAN";

type Sizes = Readonly<
  Partial<Record<AutoMovieArchetypeMotorcycle.Dimension, number>>
>;

/**
 * An authored machine's own shape, metres and degrees, where its author states
 * none: no maker publishes these. The lean is a road rider's.
 */
export const MOTORCYCLE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeMotorcycle.Kind | "both", Sizes>
> = {
  both: {
    bodyWidth: 0.3,
    tyreGap: 0.02,
    seatBack: 0.245,
    steeringLock: 35,
    lean: MOTORCYCLE_LEAN,
    rimDepth: 0.025,
    hubDiameter: 0.1,
    spokeDiameter: 0.022,
    axleDiameter: 0.024,
    seatThickness: 0.06,
    forkTube: 0.036,
    frameTube: 0.05,
    stemShown: 0.04,
    gripLength: 0.12,
  },
  motorcycle: { pegAhead: 0.05, pegLength: 0.15, headTube: 0.14 },
  scooter: {
    boardWidth: 0.4,
    boardThickness: 0.03,
    shieldThickness: 0.04,
    shieldGap: 0.03,
    pedestal: 0.25,
  },
};
