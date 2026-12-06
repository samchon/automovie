import type { IAutoMovieIntegrateAirborneRotation, IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

/**
 * The flight's turn from the frozen body's heading by the seconds flown.
 */
export function prepareForceExchangeTurnIn(
  flight: IAutoMovieIntegrateAirborneRotation.IFlight,
  inverse: IAutoMovieQuaternion,
): (flown: number) => IAutoMovieQuaternion {
  return (flown: number): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(flight.orientation(flown), inverse),
    );
}
