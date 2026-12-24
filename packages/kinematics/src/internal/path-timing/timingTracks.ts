import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingTrack } from "./ITimingTrack";
import { squaredSlopes } from "./squaredSlopes";

/**
 * Every curve that has a limit, with the limits of a fastest pace on the first one.
 *
 * The first curve is the way itself. Of its own limit and that of the pace the lower one
 * counts. Without a limit of braking that of the gain counts for both.
 */
export function timingTracks({
  along,
  pace,
}: Pick<AutoMovieKinematicsPathTiming.IProps, "along" | "pace">): readonly ITimingTrack[] {
  return along
    .map((
      track: AutoMovieKinematicsPathTiming.ITrack,
      index: number,
    ): ITimingTrack => {
      const { curve }: AutoMovieKinematicsPathTiming.ITrack = track;
      const asked = index === 0 && pace.type === "fastest" ? pace : null;
      const gain: number = Math.min(track.acceleration ?? Infinity, asked?.acceleration ?? Infinity);
      return {
        index,
        along: curve.kind !== "scalar",
        knots: curve.times,
        ...(curve.kind === "scalar"
          ? { cubics: curve.coefficients, squares: new Float64Array(0) }
          : squaredSlopes(curve)),
        speed: Math.min(track.speed ?? Infinity, asked?.speed ?? Infinity),
        gain,
        braking: Math.min(
          track.braking ?? track.acceleration ?? Infinity,
          asked?.braking ?? asked?.acceleration ?? Infinity,
        ),
        jerk: Math.min(track.jerk ?? Infinity, asked?.jerk ?? Infinity),
      };
    })
    .filter((
      { speed, gain, braking, jerk, along: length, squares, cubics }: ITimingTrack,
    ): boolean =>
      Math.min(speed, gain, braking, jerk) < Infinity &&
      // A curve that never moves bounds nothing. The first coefficient of a number is where it stands.
      !(squares.every((square: number): boolean => square === 0) &&
        cubics.every((one: number, at: number): boolean => one === 0 || (!length && at % 4 === 0))));
}
