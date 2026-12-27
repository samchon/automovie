import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingPaceDamped,
  IAutoMovieStagingPaceEven,
  IAutoMovieStagingPaceFastest,
} from "@automovie/interface";

import { AutoMovieKinematicsKeyPassing } from "../../services/AutoMovieKinematicsKeyPassing";
import type { IBaseKey } from "./IBaseKey";
import type { IBaseTrack } from "./IBaseTrack";
import type { IKeyWay } from "./IKeyWay";
import type { IPassSpeeds } from "./IPassSpeeds";
import { alongOf } from "./alongOf";
import { keyWay } from "./keyWay";
import { lengthOf } from "./lengthOf";

/**
 * Tell how fast straight ways pass each key that states no rate, in the unit of `keyWay`.
 *
 * A fastest pace goes through a key by the rates of its limits, where the next way goes on in the
 * same direction. An even pace passes at the harmonic mean of the speeds of both ways, less
 * where the next one bends off, and it never exceeds the double of the lower one, which leaves room
 * for both ramps. Where the way turns back it rests, and so it does at the last key. A damped pace
 * comes to rest at every key, which is what it says.
 *
 * @param from Rate that is there at the first key. It counts where that key states none.
 *
 * @reference [F. N. Fritsch and J. Butland, A method for constructing local monotone piecewise cubic interpolants](https://doi.org/10.1137/0905021): the harmonic mean of two slopes.
 */
export function passSpeeds(
  { kind, limits, tolerance, time }: Pick<IBaseTrack, "kind" | "limits" | "tolerance" | "time">,
  keys: readonly IBaseKey[],
  pace: AutoMovieResolvedNumbers<IAutoMovieStagingPaceEven | IAutoMovieStagingPaceFastest | IAutoMovieStagingPaceDamped>,
  from: readonly number[],
): IPassSpeeds {
  if (pace.type === "damped" || keys.length < 3)
    return { speeds: keys.map((): number => 0), ways: null };
  const last: number = keys.length - 1;
  const ways = keys.slice(1).map((key: IBaseKey, index: number) => {
    const way: IKeyWay = keyWay(kind, keys[index]!.value, key.value);
    const begin: readonly number[] = way.read(0).slope;
    const end: readonly number[] = way.read(1).slope;
    return {
      way,
      size: way.size,
      begin,
      end,
      seconds: key.second - keys[index]!.second,
    };
  });
  /** How much of the direction in which a key is reached goes on behind it, 1 for all, and what leads aside. */
  const bendAt = (key: number): readonly [on: number, aside: number] => {
    const [before, after] = [ways[key - 1]!.end, ways[key]!.begin];
    const share: number = alongOf(before, after);
    const [reached, aside]: readonly [number, number] = [
      lengthOf(before),
      lengthOf(
        before.map((one: number, c: number): number => one - share * after[c]!),
      ),
    ];
    return reached === 0
      ? [0, 0]
      : [(share * lengthOf(after)) / reached, aside / reached];
  };

  if (pace.type === "even")
    return {
      speeds: keys.map((_: IBaseKey, key: number): number => {
        if (key === 0 || key === last) return 0;
        const [before, after] = [ways[key - 1]!, ways[key]!];
        const [on]: readonly [number, number] = bendAt(key);
        if (on <= 0 || before.size === 0 || after.size === 0) return 0;
        return (2 * on) /
          (before.seconds / before.size + after.seconds / after.size);
      }),
      ways,
    };

  const { acceleration, braking = acceleration, jerk, speed }: typeof pace = pace;
  const least = (
    ...bounds: readonly (number | null | undefined)[]
  ): number | null => {
    const known: readonly number[] = bounds.filter(
      (bound): bound is number => bound !== null && bound !== undefined,
    );
    return known.length ? Math.min(...known) : null;
  };
  return {
    speeds: AutoMovieKinematicsKeyPassing.rates({
      ways: ways.map(({ size }) => size),
      seconds: ways.map(({ seconds }) => seconds),
      stated: keys.map(({ rate }: IBaseKey, key: number): number | null => {
        if (key === 0)
          return Math.max(0, alongOf(rate ?? from, ways[0]!.begin)) * ways[0]!.size;
        const { end, size } = ways[key - 1]!;
        if (rate !== null) return Math.max(0, alongOf(rate, end)) * size;
        if (key === last) return 0;
        const [on, aside]: readonly [number, number] = bendAt(key);
        // No way goes faster at its end than three times its mean speed without running back.
        return on > 0 && 3 * aside * lengthOf(ways[key]!.begin) <= tolerance
          ? null
          : 0;
      }),
      speed: least(limits.speed, speed),
      acceleration: least(limits.acceleration, acceleration),
      braking: least(limits.acceleration, braking),
      jerk: jerk ?? null,
      tolerance: time,
    }),
    ways,
  };
}
