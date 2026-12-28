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
  const numbers: readonly number[] = Array.from(coordinates);
  const freedoms: readonly (IAutoMovieRigFreedom | null)[] = numbers.map(
    (one: number) => coordinateFreedom(rig, one),
  );
  const costs: number = freedoms.filter(
    (one: IAutoMovieRigFreedom | null): boolean => one?.comfort !== undefined,
  ).length;
  const eased: boolean = numbers.length > 1 && shares === null && costs > 0;
  if (eased && costs < numbers.length)
    return `The parts follow from their comfort, and ${numbers.length - costs} of ${numbers.length} state none.`;

  if (numbers.length === 1) {
    return {
      values: [value],
      rates: rate === null ? null : [rate === 0 ? 0 : rate],
    };
  }
  const parts = numbers.map((number: number, part: number) =>
    coordinatePart(rig, number, shares?.[part] ?? 1 / numbers.length),
  );
  const needRates: boolean = rate !== null && rate !== 0;
  const outRates: number[] | undefined = needRates
    ? new Array<number>(numbers.length)
    : undefined;
  let values: number[];
  if (!eased) {
    values = divideByShares(parts, value, needRates ? rate! : undefined, outRates);
  } else {
    const unit: number = rig.coordinates[numbers[0]!]!.unit === "deg"
      ? AutoMovieGeometryMath.radians(1)
      : 1;
    values = divideByComfort(
      parts.map((part, index: number) => ({
        ...part,
        parts: partComfort(freedoms[index]!.comfort!, part.rest, unit),
      })),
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
