import type {
  IAutoMovieConicArcField,
  IAutoMovieConicFieldJet,
  IAutoMovieConicHermite,
  IAutoMovieViewConic,
  IAutoMovieViewSectionField,
} from "@automovie/interface";

import { read as arcFieldRead } from "../engineConicArcField/read";
import { read as hermiteFieldRead } from "../engineConicHermiteField/read";
import { failure } from "../engineViewSectionField/failure";
import { lift } from "./lift";

/** Evaluate one descriptor after validating this preparation's metadata. */
export function evaluate(
  prepared: IAutoMovieViewSectionField.IPrepared,
  ray: IAutoMovieViewConic.IRay,
): IAutoMovieViewSectionField.IRead {
  if (
    ray.quarter < 0 ||
    ray.quarter >= 4 ||
    (ray.kind === "conic" && ray.native === null) ||
    (ray.kind !== "conic" &&
      ray.position === "interior" &&
      ray.clock === null)
  )
    return failure(
      "The section field has no supported same-geometry numeric ray descriptor.",
    );
  const quarter: IAutoMovieViewConic.IQuarter<IAutoMovieConicFieldJet.IJet> =
    prepared.source.quarters[ray.quarter]!;
  let reading:
    | IAutoMovieConicArcField.IReading
    | IAutoMovieConicArcField.IFailure;
  if (ray.kind === "conic")
    reading = arcFieldRead(quarter.extents, quarter.shoulder, ray);
  else {
    const patch: IAutoMovieConicHermite.IPatch<IAutoMovieConicFieldJet.IJet> | null =
      ray.kind === "start" ? quarter.start : quarter.end;
    if (patch === null)
      return failure(
        "The selected G2 piece has no corresponding source preparation.",
      );
    reading = hermiteFieldRead(patch, ray);
  }
  return !reading.success ? reading : lift(reading);
}
