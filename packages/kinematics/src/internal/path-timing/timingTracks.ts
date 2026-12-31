import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingTrack } from "./ITimingTrack";
import { lineTurns } from "./lineTurns";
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
  const result: ITimingTrack[] = [];
  for (let index: number = 0; index < along.length; ++index) {
    const track: AutoMovieKinematicsPathTiming.ITrack = along[index]!;
    const asked = index === 0 && pace.type === "fastest" ? pace : null;
    const speed: number = Math.min(track.speed ?? Infinity, asked?.speed ?? Infinity);
    const gain: number = Math.min(track.acceleration ?? Infinity, asked?.acceleration ?? Infinity);
    const braking: number = Math.min(
      track.braking ?? track.acceleration ?? Infinity,
      asked?.braking ?? asked?.acceleration ?? Infinity,
    );
    const jerk: number = Math.min(track.jerk ?? Infinity, asked?.jerk ?? Infinity);
    if (Math.min(speed, gain, braking, jerk) === Infinity) continue;
    const { curve }: AutoMovieKinematicsPathTiming.ITrack = track;
    const alongCurve: boolean = curve.kind !== "scalar";
    const { cubics, squares } = alongCurve
      ? squaredSlopes(curve)
      : { cubics: curve.coefficients, squares: new Float64Array(0) };
    // A curve that never moves bounds nothing. The first coefficient of a number is where it stands.
    if (
      squares.every((square: number): boolean => square === 0) &&
      cubics.every((one: number, at: number): boolean => one === 0 || (!alongCurve && at % 4 === 0))
    )
      continue;
    result.push({
      index,
      along: alongCurve,
      knots: curve.times,
      cubics,
      squares,
      ...(alongCurve && { turns: lineTurns(curve) }),
      speed,
      gain,
      braking,
      jerk,
    });
  }
  return result;
}
