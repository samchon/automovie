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
  },
  motorcycle: { pegAhead: 0.05, pegLength: 0.15 },
  scooter: { boardWidth: 0.4, shieldThickness: 0.04, pedestal: 0.25 },
};
