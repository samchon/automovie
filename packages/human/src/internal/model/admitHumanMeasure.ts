import type { IAutoMovieHumanError } from "@automovie/interface";

import type { IHumanParameterMeasure } from "../parameter-resolution/IHumanParameterMeasure";
import type { IHumanParameterRange } from "../parameter-resolution/IHumanParameterRange";
import { humanParameterDomain } from "../parameter-resolution/humanParameterDomain";
import { humanParameterError } from "../parameter-resolution/humanParameterError";

/** A stated number as its field admits it, or `undefined` where nothing usable is stated. */
export function admitHumanMeasure(
  value: number | undefined,
  rule: IHumanParameterRange | IHumanParameterMeasure,
  path?: string,
  warnings?: IAutoMovieHumanError[],
): number | undefined {
  if (value === undefined) return undefined;
  const { admits, expected, nearest }: ReturnType<typeof humanParameterDomain> = humanParameterDomain(
    rule,
  );
  if (admits(value)) return value;
  const near: number | undefined = nearest(value);
  if (path !== undefined) warnings?.push({
    ...humanParameterError("measurement", path, expected,
      near === undefined
        ? "Observation outside its declared domain. It counts as not stated."
        : `Observation outside its declared domain. It counts as ${near}.`, value),
    severity: "warning",
  });
  return near;
}
