import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { constantPieces } from "./constantPieces";
import { curveOfKeys } from "./curveOfKeys";
import { spanPieces } from "./spanPieces";

/**
 * Write a number that is fixed or keyed as pieces between two seconds, exactly.
 *
 * @param seconds The second of each key, `Infinity` for one that never comes.
 * @returns `null` when no key ever comes, so that nothing states the number.
 */
export function writeKeys(
  scalar: AutoMovieKinematicsNumberWriting.IProps["scalar"],
  seconds: readonly number[],
  begin: number,
  end: number,
): IAutoMovieStagedCurve | null {
  let curve: IAutoMovieStagedCurve | number | null;
  if (typeof scalar === "number") curve = scalar;
  else {
    const keys = [];
    for (let i = 0; i < scalar.keys.length; ++i) {
      const second = seconds[i]!;
      if (!Number.isFinite(second)) continue;
      const { value, rate } = scalar.keys[i]!;
      keys.push({ second, value, rate: rate ?? null });
    }
    curve = curveOfKeys(keys);
  }
  if (curve === null) return null;
  return typeof curve === "number"
    ? constantPieces(curve, begin, end)
    : spanPieces(curve, begin, end);
}
