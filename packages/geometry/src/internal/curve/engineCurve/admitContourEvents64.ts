import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import type { IAutoMovieAdmitContourEvents64 } from "../../../geometry/curve/IAutoMovieAdmitContourEvents64";
import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { admitContourEventsResult64 } from "./admitContourEventsResult64";

/** Read contour events for a caller requiring ordered bracket addresses. */
export function admitContourEvents64(
  input: IAutoMovieContourLoft64,
): IAutoMovieAdmitContourEvents64.IResult {
  const result = admitContourEventsResult64(input);
  if (!result.success) throw new Error(readGeometryFailureReason(result));
  return result.value;
}
