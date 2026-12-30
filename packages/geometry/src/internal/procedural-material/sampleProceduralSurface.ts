import type { IAutoMovieSampleProceduralSurface } from "@automovie/interface";

import { samplePoint } from "./samplePoint";
import { surfaceSample } from "./surfaceSample";

export function sampleProceduralSurface(
  props: IAutoMovieSampleProceduralSurface.IProps,
): IAutoMovieSampleProceduralSurface.IResult {
  return surfaceSample(props.surface, () =>
    props.type === "object"
      ? [props.point.x, props.point.y, props.point.z]
      : samplePoint(props.surface)(props),
  );
}
