import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * The flight's turn from the frozen body's heading by the seconds flown.
 */
export function prepareForceExchangeTurnIn(
  flight: IAutoMovieIntegrateAirborneRotation.IFlight,
  inverse: IAutoMovieQuaternion,
): (flown: number) => IAutoMovieQuaternion {
  return (flown: number): IAutoMovieQuaternion =>
    AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(flight.orientation(flown), inverse),
    );
}
