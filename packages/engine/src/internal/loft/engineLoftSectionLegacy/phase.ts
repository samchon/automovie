import type { IAutoMovieLoftSectionLegacy, IAutoMovieLoftSectionPhase } from "@automovie/interface";
import { AutoMovieEngineSplineCurve } from "../../../geometry/AutoMovieEngineSplineCurve";

import { admit } from "./admit";

export function phase(
  prepared: IAutoMovieLoftSectionLegacy.IPrepared,
  phi: number,
): IAutoMovieLoftSectionPhase {
  const q: [number, number, number, number, number, number] =
    AutoMovieEngineSplineCurve.jet(prepared.rows[0], prepared.order, phi);
  return admit({ p: [q[0], q[1]], t: [q[2], q[3]], tt: [q[4], q[5]] });
}
