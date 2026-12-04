import type { IAutoMovieConstructionOutlineParameter, IAutoMovieLoftChain, IAutoMovieViewAxis, IAutoMovieViewAxisJet } from "@automovie/interface";
import { AutoMovieEngineLoftAdmissionError } from "../../../geometry/AutoMovieEngineLoftAdmissionError";

import { owner } from "./owner";

export function actual(
  a: IAutoMovieLoftChain.ILayer,
  b: IAutoMovieLoftChain.ILayer,
  station: number,
  parameter?: IAutoMovieConstructionOutlineParameter,
): IAutoMovieViewAxisJet.IJet | null {
  const axis: IAutoMovieViewAxis.IAxis | null = owner(a, b);
  if (axis === null) return null;
  const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet!(
    station,
    parameter,
  );
  if (jet === null)
    throw new AutoMovieEngineLoftAdmissionError(
      `Retained axis has no analytic frame jet at station ${station} mm`,
    );
  return jet;
}
