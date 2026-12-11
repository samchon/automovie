import type {
  IAutoMovieHumanGlutealCut,
  IAutoMovieGeometryError,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanGlutealCutRecords } from "./humanGlutealCutRecords";

/**
 * Preserve the existing point-only consumer without preparing another field
 * or solving another cut.
 */
export function humanGlutealCutCreate(
  part: IAutoMovieViewPart,
  y: number,
  count: number,
): IAutoMovieHumanGlutealCut.CreateResult {
  const cut: IAutoMovieGeometryError.IResult<IAutoMovieHumanGlutealCut.IPoint[]> = humanGlutealCutRecords(
    part,
    y,
    count,
  );
  if (!cut.success) return cut;
  return {
    success: true,
    value: cut.value.map(
      (record: IAutoMovieHumanGlutealCut.IPoint): [number, number] =>
        record.point,
    ),
  };
}
