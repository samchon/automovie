import type { IAutoMovieConicArcField } from "../../../geometry/curve/IAutoMovieConicArcField";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { read as arcFieldRead } from "../engineConicArcField/read";
import { read as hermiteFieldRead } from "../engineConicHermiteField/read";
import { lift } from "./lift";

/** Evaluate one descriptor after validating this preparation's metadata. */
export function evaluate(
  prepared: IAutoMovieViewSectionField.IPrepared,
  ray: IAutoMovieViewConic.IRay,
): IAutoMovieViewSectionField.IRead {
  if (
    !(ray.quarter >= 0 && ray.quarter < 4) ||
    !Number.isInteger(ray.quarter) ||
    (ray.kind === "conic" && ray.native === null) ||
    (ray.kind !== "conic" &&
      ray.position === "interior" &&
      ray.clock === null)
  )
    return refuseGeometry(
      "measurement",
      "The section field has no supported same-geometry numeric ray descriptor.",
      { path: "$input.ray", value: ray },
    );
  const quarter: IAutoMovieViewConic.IQuarter<IAutoMovieConicFieldJet.IJet> =
    prepared.source.quarters[ray.quarter]!;
  let reading: IAutoMovieConicArcField.IRead;
  if (ray.kind === "conic")
    reading = arcFieldRead(quarter.extents, quarter.shoulder, ray);
  else {
    const patch: IAutoMovieConicHermite.IPatch<IAutoMovieConicFieldJet.IJet> | null =
      ray.kind === "start" ? quarter.start : quarter.end;
    if (patch === null)
      return refuseGeometry(
        "measurement",
        "The selected G2 piece has no corresponding source preparation.",
        { path: "$input.ray", value: ray },
      );
    reading = hermiteFieldRead(patch, ray);
  }
  return !reading.success ? reading : lift(reading.value);
}
