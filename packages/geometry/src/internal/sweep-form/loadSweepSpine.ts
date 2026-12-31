import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSweepSpine,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";
import { missGeometry } from "../geometry-result/missGeometry";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { transportSweepSpine } from "./transportSweepSpine";

/** Prepare a spine transport from the authored path. */
export function loadSweepSpine(
  spine: Omit<IAutoMovieSweepSpine, "points"> & { points: IAutoMovieVector3[] },
  frames: boolean | "start",
  sources?: readonly number[],
): IAutoMovieResult<IAutoMovieSweepTransport, IAutoMovieGeometryError, null> {
  if (spine.points.length < 2)
    return refuseGeometry("surface", "sweep spine needs at least two points", {
      path: "$input.spine.points",
      value: spine.points,
    });
  const transport: IAutoMovieSweepTransport = transportSweepSpine(
    spine.points.length,
    frames,
    sources,
  );
  spine.points.forEach((p: IAutoMovieVector3, k: number): void => {
    transport.points[3 * k] = p.x;
    transport.points[3 * k + 1] = p.y;
    transport.points[3 * k + 2] = p.z;
  });
  const warnings: IAutoMovieGeometryError[] = [];
  function write(
    target: Float64Array,
    v: IAutoMovieVector3 | undefined,
    what: "start" | "end",
  ): void {
    if (v === undefined) return;
    if (v.x === 0 && v.y === 0 && v.z === 0)
      warnings.push({
        ...missGeometry("surface", `sweep spine ${what} tangent has no direction, so the spline keeps its own`, {
          path: `$input.spine.tangents.${what}`,
          value: v,
        }),
        severity: "warning",
      });
    target[0] = v.x;
    target[1] = v.y;
    target[2] = v.z;
  }
  transport.normal[0] = spine.normal.x;
  transport.normal[1] = spine.normal.y;
  transport.normal[2] = spine.normal.z;
  write(transport.start, spine.tangents?.start, "start");
  write(transport.end, spine.tangents?.end, "end");
  const loaded = transport.updateChecked();
  if (!loaded.success) return loaded;
  warnings.push(...(loaded.warnings ?? []));
  return warnings.length === 0
    ? { success: true, value: transport }
    : { success: true, value: transport, warnings };
}
