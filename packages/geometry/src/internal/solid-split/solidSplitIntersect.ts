import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ISolidSplitVertex } from "./ISolidSplitVertex";
import type { SolidSplitScalar } from "./SolidSplitScalar";

/** Share an exact intersection position and preserve each render edge's data. */
export function solidSplitIntersect(
  a: ISolidSplitVertex,
  b: ISolidSplitVertex,
): ISolidSplitVertex {
  const fraction: SolidSplitScalar = divideMotionKeyFractions(
    a.distance,
    subtractMotionKeyFractions(a.distance, b.distance),
  );
  const share: number = roundMotionKeyFraction(fraction);
  function position(a: number, b: number): number {
    const from: SolidSplitScalar = toMotionKeyFraction(a);
    return roundMotionKeyFraction(
      addMotionKeyFractions(
        from,
        multiplyMotionKeyFractions(
          fraction,
          subtractMotionKeyFractions(toMotionKeyFraction(b), from),
        ),
      ),
    );
  }
  function blend(a: number, b: number): number {
    return (1 - share) * a + share * b;
  }
  function vector(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return { x: blend(a.x, b.x), y: blend(a.y, b.y), z: blend(a.z, b.z) };
  }
  return {
    point: {
      x: position(a.point.x, b.point.x),
      y: position(a.point.y, b.point.y),
      z: position(a.point.z, b.point.z),
    },
    normal: a.normal === null ? null : vector(a.normal, b.normal!),
    uv:
      a.uv === null
        ? null
        : { x: blend(a.uv.x, b.uv!.x), y: blend(a.uv.y, b.uv!.y) },
    ...(a.color === undefined ? {} : { color: vector(a.color, b.color!) }),
    ...(a.relief === undefined ? {} : { relief: blend(a.relief, b.relief!) }),
    distance: MOTION_KEY_ZERO,
  };
}
