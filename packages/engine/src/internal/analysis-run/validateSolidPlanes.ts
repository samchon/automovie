import {
  IAutoMovieHalfSpacePlane,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieEngineAnalysisMinSolidPlanes } from "../../analysis/AutoMovieEngineAnalysisMinSolidPlanes";

export function validateSolidPlanes(
  planes: readonly IAutoMovieHalfSpacePlane[],
  path: string,
  label: string,
  out: IAutoMovieViolationAppendSink.IDirection,
): void {
  if (planes.length < AutoMovieEngineAnalysisMinSolidPlanes)
    out.push(
      "range",
      path,
      `a convex ${label} needs at least ${AutoMovieEngineAnalysisMinSolidPlanes} half-spaces to bound a solid, but had ${planes.length}`,
      planes.length,
    );
  for (let index: number = 0; index < planes.length; ++index) {
    const plane: IAutoMovieHalfSpacePlane | undefined = planes[index];
    const slotPath: string = `${path}[${index}]`;
    if (plane === undefined) {
      out.push(
        "type",
        slotPath,
        "a resident plane slot must contain its declared record",
        plane,
      );
      continue;
    }
    out.direction(
      `${path}[${index}].normal`,
      plane.normal,
      `${label} plane normal`,
    );
  }
}
