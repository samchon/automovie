import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

type Sizes = Readonly<
  Partial<Record<AutoMovieArchetypeMotorcycle.Dimension, number>>
>;

/**
 * A machine's own shape, metres and degrees, where its author states none: what
 * every machine has, and what pegs or a floorboard bring with them. The sizes are
 * estimates, since no maker publishes them. The greatest lean is
 * about that of a rider on the road.
 *
 * @reference [Pirelli](https://www.pirelli.com/global/en-ww/road/motorcycles/tyres/passion-for-the-two-wheels-big-challenge-high-performance-tires-49601/):
 *   a lean of about 50 degrees on the road.
 */
export const MOTORCYCLE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeMotorcycle.Feet, Sizes> & { both: Sizes & { readonly lean: number } }
> = {
  both: {
    bodyWidth: 0.3,
    tyreGap: 0.02,
    seatBack: 0.245,
    steeringLock: 35,
    lean: 50,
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
  pegs: { pegAhead: 0.05, pegLength: 0.15, headTube: 0.14 },
  board: {
    boardWidth: 0.4,
    boardThickness: 0.03,
    shieldThickness: 0.04,
    shieldGap: 0.03,
    pedestal: 0.25,
  },
};
