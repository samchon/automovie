import type { IAutoMovieHumanGlutealCut, IAutoMovieResult, IAutoMovieViewPart } from "@automovie/interface";

import { records } from "./records";

export function create(
  part: IAutoMovieViewPart,
  y: number,
  count: number,
): IAutoMovieHumanGlutealCut.CreateResult {
  const cut: IAutoMovieResult<IAutoMovieHumanGlutealCut.IPoint[]> = records(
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
