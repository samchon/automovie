import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * The weight of the tuck through one carried swing. A fore's rises from its
 * liftoff to final hind liftoff and falls from the middle of the flight to
 * its landing. A hind's rises from final hind liftoff to first fore landing
 * and falls to its own landing: St George et al. 2021 put the hinds' greatest
 * shortening at 68.5 to 87 % of the jump stride, late in the flight.
 * @returns The reader of the film second, the swing's liftoff second, final
 * hind liftoff, first fore landing, the swing's landing second and whether
 * the swing is a fore's: the weight, zero to one.
 */
export function prepareWeightEquineTuck(): (
  t: number,
  lift: number,
  takeoff: number,
  landing: number,
  land: number,
  fore?: boolean,
) => number {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function weight(
    t: number,
    lift: number,
    takeoff: number,
    landing: number,
    land: number,
    fore: boolean = true,
  ): number {
    if (!fore) return weight(t, takeoff, landing, landing, land);
    const middle: number = (takeoff + landing) / 2;
    const rising: number = takeoff > lift ? (t - lift) / (takeoff - lift) : 1;
    const falling: number = land > middle ? (land - t) / (land - middle) : 0;
    return (
      share(Math.max(0, Math.min(1, rising))) *
      share(Math.max(0, Math.min(1, falling)))
    );
  }
  return weight;
}
