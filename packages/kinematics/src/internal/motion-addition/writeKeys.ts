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
  const curve: IAutoMovieStagedCurve | number | null =
    typeof scalar === "number"
      ? scalar
      : curveOfKeys(
          scalar.keys.map(({ value, rate }, index) => ({
            second: seconds[index]!,
            value,
            rate: rate ?? null,
          })),
        );
  if (curve === null) return null;
  return typeof curve === "number"
    ? constantPieces(curve, begin, end)
    : spanPieces(curve, begin, end);
}
