import type {
  IAutoMovieSubjectBox,
  IAutoMovieTravelMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { transformDirection } from "../matrix/matrix4/transformDirection";
import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import { boundWorldPoints } from "../world-point-bounds/boundWorldPoints";
import type {
  ISweptCornerBoundsReachResult,
} from "./ISweptCornerBoundsReachResult";
import { applyMatrix } from "./applyMatrix";

/*
 * The world bounds one leaf corner reaches across a panel's whole travel.
 */
export function sweptCornerBounds(
  base: readonly number[],
  motion: IAutoMovieTravelMotion,
  corner: IAutoMovieVector3,
): IAutoMovieSubjectBox {
  const axis: IAutoMovieVector3 = normalize(motion.axis);
  if (motion.kind === "prismatic")
    return boundWorldPoints(
      [motion.min, motion.max].map(
        (value: number): IAutoMovieVector3 =>
          applyMatrix(
            base,
            add(
              corner,
              scale(axis, value),
            ),
          ),
      ),
    )!;
  const offset: IAutoMovieVector3 = subtract(
    corner,
    motion.pivot,
  );
  const along: IAutoMovieVector3 = scale(
    axis,
    dot(axis, offset),
  );
  const center: IAutoMovieVector3 = applyMatrix(
    base,
    add(motion.pivot, along),
  );
  const cosine: IAutoMovieVector3 = transformDirection(
    base,
    subtract(offset, along),
  );
  const sine: IAutoMovieVector3 = transformDirection(
    base,
    cross(axis, offset),
  );
  function reach(component: "x" | "y" | "z"): ISweptCornerBoundsReachResult {
    const phase: number = Math.atan2(sine[component], cosine[component]);
    const angles: number[] = [motion.min, motion.max];
    const first: number = Math.ceil((motion.min - phase) / Math.PI);
    const last: number = Math.floor((motion.max - phase) / Math.PI);
    for (let step: number = first; step <= last; ++step)
      angles.push(phase + step * Math.PI);
    const values: number[] = angles.map(
      (angle: number): number =>
        center[component] +
        cosine[component] * Math.cos(angle) +
        sine[component] * Math.sin(angle),
    );
    return { low: Math.min(...values), high: Math.max(...values) };
  }
  const x: { low: number; high: number } = reach("x");
  const y: { low: number; high: number } = reach("y");
  const z: { low: number; high: number } = reach("z");
  return {
    min: { x: x.low, y: y.low, z: z.low },
    max: { x: x.high, y: y.high, z: z.high },
  };
}
