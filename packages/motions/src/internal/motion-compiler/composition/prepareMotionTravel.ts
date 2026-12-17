import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
} from "@automovie/interface";

import { baseTravel } from "../../base/baseTravel";
import { measureHumanRoute } from "../../base/measureHumanRoute";
import { prepareRoutedHumanTravel } from "../../gait-admission/prepareRoutedHumanTravel";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { isFixedWorldFrameTarget } from "../../reference-frames/isFixedWorldFrameTarget";
import type { IMotionTravel } from "./IMotionTravel";

/**
 * Measure a single leg and bind its gait to this entry and route until the
 * author supplies the clock. A refused prefix still carries its diagnostics.
 */
export function prepareMotionTravel(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IRoute & { stance?: never; pass?: never },
): IMotionTravel {
  type Walk = ReturnType<ReturnType<typeof prepareRoutedHumanTravel>>;
  const read: IAutoMovieResult<Walk, IAutoMovieMotionError, null> =
    readHumanValidation(context, (): Walk =>
      prepareRoutedHumanTravel(context, route)(0),
    );
  const walked: Walk = read.success ? read.value : read;
  // Live frames, moving supports and formations are read at placement.
  const fixed: boolean = walked.value !== null && isFixedWorldFrameTarget(route.target) &&
    (route.via === undefined || route.via.every(isFixedWorldFrameTarget)) &&
    route.on === undefined && route.station === undefined &&
    (route.facing === undefined || route.facing === "path" || route.facing.type === "yaw" ||
      isFixedWorldFrameTarget(route.facing));
  return {
    measured: walked.value === null
      ? noHumanMotionValue(walked)
      : { ...walked, value: measureHumanRoute([walked.value]) },
    place<Instant extends string>(
      window: Pick<IAutoMovieMotionHumanBase.ITravel<Instant>, "phases" | "start" | "end">,
      clock?: Pick<Walk, "warnings">,
    ): ReturnType<typeof baseTravel<Instant>> {
      if (walked.value === null) return noHumanMotionValue(walked);
      const { phases, start, end } = window;
      const placed: ReturnType<typeof baseTravel<Instant>> = withContactWarnings(
        baseTravel(context, { ...route, phases, start, end }, {
          measured: walked,
          ...(fixed && { fixed: { plan: walked.value, complete: walked.success } }),
        }),
        walked,
        clock,
      );
      if (walked.success) return placed;
      return {
        ...placed,
        success: false,
        errors: placed.success ? walked.errors : [...walked.errors, ...placed.errors],
      };
    },
  };
}
