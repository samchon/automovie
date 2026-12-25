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

/** Step by which the parts are read beside a value, as a share of its size. */
const BESIDE: number = AutoMovieGeometryMath.pow(2, -20);

/**
 * Divide a value and its rate among the coordinates that share it, or say why it has no
 * parts.
 *
 * Stated shares divide it, and without them the least sum of the costs that the rig states
 * for its coordinates. Where none states a cost, all parts are equal. The parts change by
 * straight pieces with the value, so what they do beside it gives their rates.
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

  const divide = (whole: number): number[] => {
    if (numbers.length === 1) return [whole];
    const parts = numbers.map((number: number, part: number) =>
      coordinatePart(rig, number, shares?.[part] ?? 1 / numbers.length),
    );
    if (!eased) return divideByShares(parts, whole);
    const unit: number = rig.coordinates[numbers[0]!]!.unit === "deg"
      ? AutoMovieGeometryMath.radians(1)
      : 1;
    return divideByComfort(
      parts.map((part, index: number) => ({
        ...part,
        parts: partComfort(freedoms[index]!.comfort!, part.rest, unit),
      })),
      whole,
    );
  };
  const values: number[] = divide(value);
  if (rate === null) return { values, rates: null };
  if (numbers.length === 1 || rate === 0)
    return { values, rates: values.map((): number => (rate === 0 ? 0 : rate)) };
  const step: number = Math.sign(rate) * BESIDE * Math.max(1, Math.abs(value));
  const beside: number[] = divide(value + step);
  return {
    values,
    rates: beside.map(
      (one: number, part: number): number => ((one - values[part]!) / step) * rate,
    ),
  };
}

/** What each coordinate has of a stated value. */
interface IDividedValue {
  readonly values: readonly number[];

  /** Per second, or `null` when none is stated. */
  readonly rates: readonly number[] | null;
}
