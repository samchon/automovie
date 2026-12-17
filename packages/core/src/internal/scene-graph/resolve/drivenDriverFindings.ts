import type {
  IAutoMovieConstraintError,
  IAutoMovieDrivenDriver,
} from "@automovie/interface";

import { drivenCurveFindings } from "./drivenCurveFindings";
import { drivenOutputFinding } from "./drivenOutputFinding";
import { missingDrivenRange } from "./missingDrivenRange";

/** Validate a driven descriptor at its authored profile address. */
export function drivenDriverFindings(
  driver: IAutoMovieDrivenDriver,
  path: string,
): IAutoMovieConstraintError[] {
  const errors: IAutoMovieConstraintError[] = [];
  const output = drivenOutputFinding(driver.output, `${path}.output`);
  if (output !== null) errors.push(output);
  if (driver.curve !== null && driver.curve !== undefined)
    errors.push(...drivenCurveFindings(driver.curve, `${path}.curve`));
  else {
    if (driver.inRange === undefined)
      errors.push(missingDrivenRange(`${path}.inRange`));
    if (driver.outRange === undefined)
      errors.push(missingDrivenRange(`${path}.outRange`));
  }
  return errors;
}
