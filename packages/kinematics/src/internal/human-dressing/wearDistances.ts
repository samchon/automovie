import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IWearRequest } from "./IWearRequest";

export function wearDistances(
  row: Reader.IAction,
  part: IWearRequest,
): IAutoMovieResult<readonly [number, number], IAutoMovieCompilerFinding, null> {
  if (part.type === "gripOn") return { success: true, value: [0, 0] };
  const { setback, retreat, prop } = part.props;
  function metres(value: typeof setback): number | undefined {
    if (typeof value === "number") return value;
    if (value && (!("type" in value) || value.type !== "default" || value.key !== "place.setback" ||
        value.share !== undefined || value.load !== undefined)) return undefined;
    const matches = row.defaults.filter((use) => use.key === "place.setback");
    if (matches.length !== 1) return undefined;
    const use = matches[0]!;
    const { source } = use;
    if (source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
      return undefined;
    return use.unit === "m" && typeof use.value === "number" ? use.value : undefined;
  }
  const approach: number | undefined = metres(setback);
  const withdrawal: number | undefined = retreat === undefined ? approach : metres(retreat);
  if (approach !== undefined && withdrawal !== undefined &&
      approach >= 0 && approach < Infinity && withdrawal >= 0 && withdrawal < Infinity) {
    return { success: true, value: [approach, withdrawal] };
  }
  return motionFailure("motion.dressing", "range", prop, "measured approach and withdrawal distances in metres",
    "The placement lacks a sourced nonnegative distance.");
}
