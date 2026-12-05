import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";

import type { QuadrupedCornerClear } from "./QuadrupedCornerClear";

/**
 * The foothold mover for a footing scene.
 * Parameter scene: The authored footing, absent for level ground.
 * Returns: The mover; the identity without footing.
 */
export function ofQuadrupedCorner(
  scene: AutoMovieArchetypeQuadrupedFooting.IScene | undefined,
): QuadrupedCornerClear {
  if (scene === undefined) return (point: IAutoMovieVector3) => point;
  const planes: readonly AutoMovieArchetypeQuadrupedFooting.IPlane[] =
    scene.planes;
  function inside(
    plane: AutoMovieArchetypeQuadrupedFooting.IPlane,
    point: IAutoMovieVector3,
  ): boolean {
    return (
      point.x >= plane.x[0] &&
      point.x < plane.x[1] &&
      point.z >= plane.z[0] &&
      point.z < plane.z[1]
    );
  }
  function height(
    plane: AutoMovieArchetypeQuadrupedFooting.IPlane,
    point: IAutoMovieVector3,
  ): number {
    return (
      plane.origin.y +
      (point.x - plane.origin.x) * plane.slope.x +
      (point.z - plane.origin.z) * plane.slope.z
    );
  }
  return (point: IAutoMovieVector3, reach: number): IAutoMovieVector3 => {
    let moved: IAutoMovieVector3 = point;
    for (const axis of AXES) {
      // The highest plane under the foothold carries it, as the footing's landing chooses.
      const under: AutoMovieArchetypeQuadrupedFooting.IPlane | undefined =
        planes
          .filter(
            (plane: AutoMovieArchetypeQuadrupedFooting.IPlane): boolean =>
              inside(plane, moved),
          )
          .reduce(
            (
              best: AutoMovieArchetypeQuadrupedFooting.IPlane | undefined,
              plane: AutoMovieArchetypeQuadrupedFooting.IPlane,
            ): AutoMovieArchetypeQuadrupedFooting.IPlane =>
              best === undefined || height(plane, moved) > height(best, moved)
                ? plane
                : best,
            undefined,
          );
      if (under === undefined) return moved;
      const across: Axis = axis === "x" ? "z" : "x";
      for (const other of planes) {
        if (other === under) continue;
        if (
          moved[across] < other[across][0] ||
          moved[across] >= other[across][1]
        )
          continue;
        for (const side of [0, 1] as const) {
          const edge: number = under[axis][side];
          if (other[axis][1 - side] !== edge) continue;
          if (Math.abs(moved[axis] - edge) >= reach) continue;
          const low: AutoMovieArchetypeQuadrupedFooting.IPlane =
            side === 0 ? other : under;
          const high: AutoMovieArchetypeQuadrupedFooting.IPlane =
            side === 0 ? under : other;
          if (low.slope[axis] >= high.slope[axis]) continue;
          const clear: number = side === 0 ? edge + reach : edge - reach;
          if (clear < under[axis][0] || clear >= under[axis][1]) continue;
          moved = {
            ...moved,
            [axis]: clear,
            y: moved.y + (clear - moved[axis]) * under.slope[axis],
          };
        }
      }
    }
    return moved;
  };
}

/**
 * Both axes, in the order a foothold is cleared along them.
 */
const AXES: readonly Axis[] = ["x", "z"];

/**
 * The two horizontal axes a plane bounds.
 */
type Axis = "x" | "z";
