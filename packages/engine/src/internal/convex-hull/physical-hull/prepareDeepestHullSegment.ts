import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../../vectors/vector3/dot";
import { subtract } from "../../vectors/vector3/subtract";

/*
 * The parameter minimising the greatest face plane distance along the segment,
 * when that least value is not positive; null when the segment stays outside
 * the solid.
 */
export function prepareDeepestHullSegment(
  faces: readonly Pick<IAutoMoviePhysicalHullFaces.IFace, "normal" | "offset">[],
): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number | null {
  return (a, b) => {
    const e: IAutoMovieVector3 = subtract(b, a);
    const level: Float64Array = new Float64Array(faces.length);
    const slope: Float64Array = new Float64Array(faces.length);
    for (let f: number = 0; f < faces.length; f++) {
      level[f] = dot(faces[f]!.normal, a) - faces[f]!.offset;
      slope[f] = dot(faces[f]!.normal, e);
    }
    // The plane greatest just after the start: the steepest among equals.
    let current: number = 0;
    for (let f: number = 0; f < level.length; f++) {
      const l: number = level[f]!;
      if (
        l > level[current]! ||
        (l === level[current]! && slope[f]! > slope[current]!)
      )
        current = f;
    }
    let t: number = 0;
    while (slope[current]! < 0) {
      let meet: number = 1;
      let after: number = -1;
      for (let f: number = 0; f < level.length; f++) {
        if (slope[f]! <= slope[current]!) continue;
        const s: number =
          (level[current]! - level[f]!) / (slope[f]! - slope[current]!);
        if (s < meet || (s === meet && after >= 0 && slope[f]! > slope[after]!)) {
          meet = s;
          after = f;
        }
      }
      if (after < 0) {
        t = 1;
        break;
      }
      t = Math.max(t, meet);
      current = after;
    }
    return level[current]! + slope[current]! * t > 0 ? null : t;
  };
}
