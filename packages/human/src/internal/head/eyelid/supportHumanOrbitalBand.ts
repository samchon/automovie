import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyelid,
} from "@automovie/interface";

import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import { humanEyelidRule } from "./humanEyelidRule";
import { humanOrbitalTriangleDeficit } from "./humanOrbitalTriangleDeficit";

/**
 * Keep the skin seam fixed. Use each incident triangle's complete projected
 * support, since even clear endpoints can leave its interior inside the eye.
 * The adjustment moves only forward, so one incident constraint cannot undo
 * another or change the projected opening.
 */
export function supportHumanOrbitalBand(
  globe: IAutoMovieHumanEyelid.IGlobe,
  columns: AutoMovieVector3Tuple[][],
  rows: number,
): void {
  const offset: number = humanEyeGlobeDerive().cornealCentre;
  const sclera: number = humanEyeGlobeDimensions.radial +
    humanEyelidRule.clearance;
  const cornea: number = humanEyeGlobeDimensions.cornealRadius +
    humanEyelidRule.clearance;
  const lifts = new Map<AutoMovieVector3Tuple, number>();
  for (let i: number = 0; i < columns.length; i++) {
    const a = columns[i]!;
    const b = columns[(i + 1) % columns.length]!;
    for (let j: number = 0; j < rows; j++) {
      support(b[j]!, a[j]!, a[j + 1]!, j === 0 ? 2 : 0);
      support(b[j]!, a[j + 1]!, b[j + 1]!, j === 0 ? 1 : 0);
    }
  }
  for (const [point, lift] of lifts) point[0] += lift;

  function support(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    c: AutoMovieVector3Tuple,
    fixed: number,
  ): void {
    const base = [a, b, c];
    const p = base.map((value) => V.sub(value, globe.centre));
    function deficit(lift: number): number {
      for (let i: number = 0; i < 3; i++)
        p[i]![0] = base[i]![0] - globe.centre[0] + (i < fixed ? 0 : lift);
      const white: number = humanOrbitalTriangleDeficit(
        p[0]!,
        p[1]!,
        p[2]!,
        sclera,
      );
      for (const point of p) point[0] -= offset;
      return Math.max(
        white,
        humanOrbitalTriangleDeficit(p[0]!, p[1]!, p[2]!, cornea),
      );
    }
    let lift: number = deficit(0);
    if (lift <= 0) return;
    // Translation gives the exact answer in the interior. Only triangles
    // with fixed skin vertices need a monotone solve for the free corners.
    if (fixed !== 0) {
      let lo: number = 0;
      while (deficit(lift) > 0) {
        lo = lift;
        lift *= 2;
        if (lift > 2 * sclera)
          throw new Error("Eyelid attachment does not clear the globe");
      }
      while (lift - lo > Number.EPSILON * sclera) {
        const mid: number = (lo + lift) / 2;
        if (mid === lift || mid === lo) break;
        if (deficit(mid) > 0) lo = mid;
        else lift = mid;
      }
    }
    for (let i: number = fixed; i < 3; i++) {
      const point = base[i]!;
      lifts.set(point, Math.max(lift, lifts.get(point) ?? 0));
    }
  }
}
