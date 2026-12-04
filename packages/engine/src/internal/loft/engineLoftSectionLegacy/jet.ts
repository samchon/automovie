import type { IAutoMovieLoftSectionJet, IAutoMovieLoftSectionLegacy, IAutoMovieLoftSectionPhase } from "@automovie/interface";
import { AutoMovieEngineSplineCurve } from "../../../geometry/AutoMovieEngineSplineCurve";

import { phase } from "./phase";
import { admit } from "./admit";

export function jet(
  prepared: IAutoMovieLoftSectionLegacy.IPrepared,
  phi: number,
): IAutoMovieLoftSectionJet {
  if (prepared.kind !== "jet")
    throw new Error("The legacy station has no prepared physical source2.");
  const q: IAutoMovieLoftSectionPhase = phase(prepared, phi);
  const first: [number, number, number, number, number, number] =
    AutoMovieEngineSplineCurve.jet(prepared.rows[1], prepared.order, phi);
  const second: [number, number, number, number, number, number] =
    AutoMovieEngineSplineCurve.jet(prepared.rows[2], prepared.order, phi);
  return admit({
    ...q,
    s: [first[0], first[1]],
    ss: [second[0], second[1]],
    st: [first[2], first[3]],
  });
}
