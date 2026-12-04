import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbRootStrip } from "@automovie/interface";

import { centralJet } from "./centralJet";

export function prepareJet(
  station: (s: number) => (phase: number) => AutoMovieVector3Tuple,
  run: number,
  step: number,
): (phase: number) => IAutoMovieHumanLimbRootStrip.IJet {
  const point = station(run);
  const before = station(run - step);
  const after = station(run + step);
  return (phase: number): IAutoMovieHumanLimbRootStrip.IJet =>
    centralJet(point(phase), before(phase), after(phase), step);
}
