import type { RefusedPath } from "./RefusedPath";

export function pathRefusal(
  axis: string,
  value: number,
  fix: string,
): RefusedPath {
  return { success: false, type: "path", axis, value, feasible: null, fix };
}
