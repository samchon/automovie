import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { encodeHumanPolynomial } from "../../prepared-tracks/encodeHumanPolynomial";
import type { IKey } from "../../prepared-tracks/prepare-human-curve/IKey";

/**
 * Share the clock proof across owned joints on one staged timeline.
 * A pair of stops has position controls at its endpoints and one nonzero
 * derivative control 5 (to - from) / h. With M the largest absolute lane,
 * its norm is at most 10 sqrt(3) M / h. A factor of 32 also covers rounding
 * of the duration and quotient. A subnormal duration is exact because both
 * endpoints are binary64 multiples of the smallest positive subnormal.
 *
 * Return undefined for the ordinary reader to handle any other interpolation,
 * uncertain bound or unrepresentable polynomial with its native diagnostics.
 * The returned reader lives only until this sequence publishes its tracks.
 */
export function compileHumanJointStops<Key extends IKey | { time: number; stop: boolean }>(
  staged: readonly Key[],
): ((
  project: (key: Key) => IAutoMovieVector3,
) => IAutoMovieMotionHumanPreparedCurve | undefined) | undefined {
  if (staged.length === 0) return undefined;
  let shortest: number = Infinity;
  const times: number[] = [];
  const keys: IKey[] = [];
  for (const key of staged) {
    const time: number = key.time;
    const stop: boolean = "type" in key ? key.type === "stop" : key.stop;
    if (!stop || !Number.isFinite(time)) return undefined;
    if (times.length !== 0) {
      const span: number = time - times[times.length - 1]!;
      if (!(span > 0 && Number.isFinite(span))) return undefined;
      shortest = Math.min(shortest, span);
    }
    times.push(time);
    keys.push({ type: "stop", time });
  }
  return (
    project: (key: Key) => IAutoMovieVector3,
  ): IAutoMovieMotionHumanPreparedCurve | undefined => {
    const values: number[][] = [];
    let maximum: number = 0;
    for (const key of staged) {
      const { x, y, z }: IAutoMovieVector3 = project(key);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
        return undefined;
      maximum = Math.max(maximum, Math.abs(x), Math.abs(y), Math.abs(z));
      values.push([x, y, z]);
    }
    if (maximum / shortest > Number.MAX_VALUE / 32) return undefined;
    return encodeHumanPolynomial(
      times.slice(), keys, 3,
      (_time: number, index: number): readonly number[] => values[index]!,
      (): readonly number[] => [0, 0, 0],
      false,
    ) ?? undefined;
  };
}
