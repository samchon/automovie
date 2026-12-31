import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

import { partComfort } from "../motion-measuring/partComfort";
import { coordinateFreedom } from "./coordinateFreedom";
import { coordinatePart } from "./coordinatePart";
import { divideByComfort } from "./divideByComfort";
import { divideByShares } from "./divideByShares";

/**
 * Divide a value and its rate among the coordinates that share it, or say why it has no
 * parts.
 *
 * Stated shares divide it, and without them the least sum of the costs that the rig states
 * for its coordinates. Where none states a cost, all parts are equal. The parts change by
 * straight pieces with the value, so the active piece's shares give their rates directly
 * in one pass without a second division.
 */
export function divideValue(
  rig: IAutoMovieResolvedRig,
  { coordinates, shares }: Pick<IAutoMovieResolvedCoordinateUse, "coordinates" | "shares">,
  value: number,
  rate: number | null,
): IDividedValue | string {
  const count: number = coordinates.length;
  if (count === 1) {
    return {
      values: [value],
      rates: rate === null ? null : [rate === 0 ? 0 : rate],
    };
  }
  let freedoms: (IAutoMovieRigFreedom | null)[] | undefined;
  let costs: number = 0;
  if (shares === null) {
    freedoms = new Array<IAutoMovieRigFreedom | null>(count);
    for (let i: number = 0; i < count; ++i) {
      const freedom: IAutoMovieRigFreedom | null = coordinateFreedom(rig, coordinates[i]!);
      freedoms[i] = freedom;
      if (freedom?.comfort !== undefined) ++costs;
    }
    if (costs > 0 && costs < count)
      return `The parts follow from their comfort, and ${count - costs} of ${count} state none.`;
  }
  const eased: boolean = shares === null && costs > 0;
  const fallbackShare: number = 1 / count;
  const parts = new Array<ReturnType<typeof coordinatePart>>(count);
  for (let i: number = 0; i < count; ++i)
    parts[i] = coordinatePart(rig, coordinates[i]!, shares?.[i] ?? fallbackShare);
  const needRates: boolean = rate !== null && rate !== 0;
  const outRates: number[] | undefined = needRates
    ? new Array<number>(count)
    : undefined;
  let values: number[];
  if (!eased) {
    values = divideByShares(parts, value, needRates ? rate! : undefined, outRates);
  } else {
    const unit: number = rig.coordinates[coordinates[0]!]!.unit === "deg"
      ? AutoMovieGeometryMath.radians(1)
      : 1;
    const weighted = new Array(count);
    for (let i: number = 0; i < count; ++i) {
      const part = parts[i]!;
      weighted[i] = {
        ...part,
        parts: partComfort(freedoms![i]!.comfort!, part.rest, unit),
      };
    }
    values = divideByComfort(
      weighted,
      value,
      needRates ? rate! : undefined,
      outRates,
    );
  }
  if (rate === null) return { values, rates: null };
  if (rate === 0) return { values, rates: values.map((): number => 0) };
  return { values, rates: outRates! };
}

/** What each coordinate has of a stated value. */
interface IDividedValue {
  readonly values: readonly number[];

  /** Per second, or `null` when none is stated. */
  readonly rates: readonly number[] | null;
}
