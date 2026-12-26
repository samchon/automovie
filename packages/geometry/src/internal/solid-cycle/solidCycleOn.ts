import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import { withGeometryWarnings } from "../geometry-result/withGeometryWarnings";

/** Whether a segment's stored vertices lie on the exact curve as built. */
export function solidCycleOn(
  curve: NonNullable<IAutoMovieSolidCycle.ICycle["along"]>,
  a: IAutoMovieSolidCycle.ICycle["chart"][number],
  b: IAutoMovieSolidCycle.ICycle["chart"][number],
): IAutoMovieResult<boolean, IAutoMovieGeometryError, null> {
  const first = curve(a[1]);
  if (!first.success) return first;
  if (first.value !== a[0]) return { ...first, value: false };
  const last = curve(b[1]);
  return withGeometryWarnings<boolean>(
    first.warnings,
    last.success ? { ...last, value: last.value === b[0] } : last,
  );
}
