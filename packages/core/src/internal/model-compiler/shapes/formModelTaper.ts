import type {
  IAutoMovieModelShapeBar,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { createModelBar, type IModelBar } from "./createModelBar";
import { createModelRod } from "./createModelRod";

/**
 * A flat bar that may bend and taper, as one box for each step of its centre
 * line.
 *
 * Follows `mjCComposite::MakeCable` and `AddCableBody` of MuJoCo 3.3.0 (commit
 * `8de9b4e4e3`, `src/user/user_composite.cc` lines 247-313 and 318-447), which
 * lay one geometry along every edge of a curve. Its geometries are all equally wide; that each box here is as wide as
 * the bar midway along it is not from that source.
 *
 * @throws {Error} If a size or the count is invalid, or it bends by its whole
 *   length.
 */
export function formModelTaper(shape: IAutoMovieModelShapeBar): IModelSolid[] {
  const { segments, taper = 1 } = shape;
  if (!Number.isInteger(segments) || segments < 1)
    throw new Error(`its ${segments} segments are no positive whole number`);
  if (!(taper > 0 && taper < Infinity))
    throw new Error(`its taper of ${taper} is no positive share`);
  return Array.from({ length: segments }, (_: unknown, k: number): IModelSolid => {
    const bar: IModelBar = createModelBar(
      curveModelTaper(shape, k / segments),
      curveModelTaper(shape, (k + 1) / segments),
    );
    const size: number = 1 - (1 - taper) * ((k + 0.5) / segments);
    return createModelRod(
      { section: { width: shape.width * size, depth: shape.depth * size } },
      bar.length,
      bar.frame,
    );
  });
}

/**
 * The centre line at a share of it from 0 to 1: the quadratic Bézier curve that
 * leaves the origin along `+Y` and ends `bend` behind it.
 *
 * @throws {Error} If it bends by its whole length or more.
 */
export function curveModelTaper(
  shape: IAutoMovieModelShapeBar,
  share: number,
): IAutoMovieVector3 {
  const { length, bend = 0 } = shape;
  if (!(length > 0 && length < Infinity && Math.abs(bend) < length))
    throw new Error(`its bend of ${bend} leaves its length of ${length} no rise`);
  return {
    x: 0,
    y: Math.sqrt(length * length - bend * bend) * share,
    z: -bend * share * share,
  };
}
