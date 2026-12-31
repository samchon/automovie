import type { IModelMeasure } from "./IModelMeasure";
import { orderedIndex } from "./orderedIndex";

/** Read both lists in their own units and preserve the chosen value's rounding error. */
export function orderedMeasure(
  by: readonly IModelMeasure[],
  values: readonly IModelMeasure[],
  index: IModelMeasure,
): IModelMeasure {
  if (!by.length || by.length !== values.length)
    throw new RangeError("An ordered selection needs one value per key and at least one key.");
  if (index.unit) throw new RangeError("An ordered rank must be unitless.");
  const keyUnit = commonUnit(by);
  const unit = values === by ? keyUnit : commonUnit(values);
  const at = orderedIndex(by, index.value);
  if (at === undefined)
    throw new RangeError(`An ordered rank must be a whole number from 0 to ${by.length - 1}.`);
  const selected: IModelMeasure = values[at]!;
  return unit === undefined || selected.unit === unit ? selected : { ...selected, unit };
}

function commonUnit(list: readonly IModelMeasure[]): string | undefined {
  let unit: string | undefined;
  for (const entry of list) {
    if (entry.unit === undefined) continue;
    if (unit !== undefined && entry.unit !== unit)
      throw new RangeError(`An ordered list mixes ${unit || "a ratio"} and ${entry.unit || "a ratio"}.`);
    unit = entry.unit;
  }
  return unit;
}
