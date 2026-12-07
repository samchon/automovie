import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLimbRootStrip,
} from "@automovie/interface";

import { humanLimbRootStripCentralJet } from "./humanLimbRootStripCentralJet";

/** Bind the central difference stencil before reading its phases. */
export function humanLimbRootStripPrepareJet(
  station: (s: number) => (phase: number) => AutoMovieVector3Tuple,
  run: number,
  step: number,
): (phase: number) => IAutoMovieHumanLimbRootStrip.IJet {
  const point = station(run);
  const before = station(run - step);
  const after = station(run + step);
  return (phase: number): IAutoMovieHumanLimbRootStrip.IJet =>
    humanLimbRootStripCentralJet(
      point(phase),
      before(phase),
      after(phase),
      step,
    );
}
