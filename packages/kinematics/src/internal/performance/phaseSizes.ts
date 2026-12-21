import type { IAutoMovieBodyMeasure, IAutoMovieMotionHumanPhasesScaled } from "@automovie/interface";

import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPhaseRequest } from "./IPhaseRequest";
import { visitPhaseSizes } from "./visitPhaseSizes";

/** Keep a partner's dimensions out of the content key for this role. */
export function phaseSizes(
  call: Pick<IPerformanceCall, "performer" | "facts"> | undefined,
  sequence: IPhaseRequest["sequence"],
  lengths?: Readonly<Partial<Record<string, number>>>,
): Pick<IPhaseRequest, "sizes"> {
  const measures = call?.facts?.measures;
  if (!measures?.length) return {};
  const measure = (name: keyof IAutoMovieBodyMeasure) =>
    measures.find((item) => item.actor === call?.performer && item.name === name)?.value;
  const sizes: Partial<Record<IAutoMovieMotionHumanPhasesScaled["by"], number>> = {};
  visitPhaseSizes(sequence, lengths, { need(by) {
    if (sizes[by] !== undefined) return;
    if (by === "legLength") {
      const thigh = measure("thigh"), shank = measure("shank");
      if (thigh !== undefined && shank !== undefined) sizes[by] = thigh + shank;
    } else {
      const value = measure(by);
      if (value !== undefined) sizes[by] = value;
    }
  } });
  return Object.keys(sizes).length ? { sizes } : {};
}
