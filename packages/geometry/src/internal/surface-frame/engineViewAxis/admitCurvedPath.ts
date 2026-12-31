import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryNaturalSpline } from "../../../geometry/curve/AutoMovieGeometryNaturalSpline";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { missGeometry } from "../../geometry-result/missGeometry";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type { ICurvedPath } from "./ICurvedPath";

/** Most nodes that one transport table can index. */
const CAPACITY: number = 0xffff_ffff;

/** Admit a curved axis's authored inputs, reporting each broken premise. */
export function admitCurvedPath(
  knots: readonly IAutoMovieViewAxis.IAxisKnot[],
  u: AutoMovieVector3Tuple,
  step: number,
): IAutoMovieResult<ICurvedPath, IAutoMovieGeometryError, null> {
  const source: IAutoMovieViewAxis.IAxisKnot[] = [...knots];
  const stations: number[] = source.map(({ station }) => station);
  const errors: IAutoMovieGeometryError[] = [];
  const check = (premise: boolean, path: string, value: unknown, reason: string): void => {
    if (premise) return;
    errors.push(missGeometry("surface", reason, { path: `$input.${path}`, value }));
  };
  check(step > 0, "step", step, "curved axis step must be positive");
  check(
    hypotBinary64(u[0], u[1], u[2]) > 0, "u", u, "u is not a nonzero direction",
  );
  check(
    source.length >= 2, "knots", source.length, "a curved axis needs at least two knots",
  );
  for (let i: number = 1; i < stations.length; ++i)
    check(
      stations[i]! > stations[i - 1]!,
      `knots[${i}].station`,
      stations[i],
      `curved axis station ${stations[i]!} does not lie past ${stations[i - 1]!}`,
    );
  if (errors.length !== 0) return { success: false, value: null, errors };

  let nodes: number = 1;
  for (let i: number = 1; i < stations.length; ++i)
    nodes += Math.max(1, Math.ceil((stations[i]! - stations[i - 1]!) / step));
  if (nodes > CAPACITY)
    return refuseGeometry("surface", "curved axis step exceeds the transport table capacity", {
      path: "$input.step",
      value: step,
    });
  const fit = (axis: 0 | 1 | 2): IAutoMovieNaturalCubicSpline =>
    AutoMovieGeometryNaturalSpline.create(
      stations,
      source.map(({ point }) => point[axis]),
    );
  const splines: ICurvedPath["splines"] = [fit(0), fit(1), fit(2)];
  for (const { xs, ys, curvatures } of splines)
    if (
      curvatures.some(overflowsBinary64) ||
      ys.some((y, i) => i > 0 && overflowsBinary64((y - ys[i - 1]!) / (xs[i]! - xs[i - 1]!)))
    )
      return refuseGeometry("surface", "curved axis has unrepresentable natural cubic coefficients", {
        path: "$input.knots",
        value: source,
      });
  return { success: true, value: { stations, splines } };
}
