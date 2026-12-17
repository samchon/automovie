import type {
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieCoreViewLoft } from "../../geometry/loft/AutoMovieCoreViewLoft";
import type { IRealizationProfiler } from "./IRealizationProfiler";
import type { IRealizeConstructionProps } from "./IRealizeConstructionProps";

/** Share the exact caller-owned loft or count and build one generating chart. */
export function resolveConstructionLoft(
  name: string,
  part: IAutoMovieViewPart,
  props: Pick<IRealizeConstructionProps, "lofts">,
  profiler: IRealizationProfiler | undefined,
): IAutoMovieViewLoft.IResult {
  const prior: IAutoMovieViewLoft.IResult | undefined = props.lofts?.get(part);
  if (prior !== undefined) {
    if (profiler !== undefined) {
      ++profiler.record.counters.loftsReused;
      ++profiler.family(name, "leaf").loftsReused;
    }
    return prior;
  }
  if (profiler === undefined) return AutoMovieCoreViewLoft.create(part);
  ++profiler.record.counters.loftsCreated;
  ++profiler.family(name, "leaf").loftsCreated;
  return profiler.measure(
    "leaf.loft",
    name,
    "leaf",
    (): IAutoMovieViewLoft.IResult => AutoMovieCoreViewLoft.create(part),
  );
}
