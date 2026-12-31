import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITraveller } from "./ITraveller";
import { linearCentre } from "./linearCentre";
import { rotateFractions } from "./rotateFractions";

/** Express a sphere's centre in the fixed axes of a box, capsule or sphere. */
export function linearPointTrack(
  first: ITraveller,
  own: ITraveller.ISolid,
  second: ITraveller,
  other: ITraveller.ISolid,
  start: number,
  end: number,
): ITrack | null {
  if (own.source.kind !== "sphere")
    return other.source.kind === "sphere"
      ? linearPointTrack(second, other, first, own, start, end)
      : null;
  const shape: ITraveller.ISolid["source"] = other.source;
  if (shape.kind !== "sphere" && shape.kind !== "box" && shape.kind !== "capsule")
    return null;
  const a: ReturnType<typeof linearCentre> = linearCentre(first, own.source.transform.position, start, end);
  const b: ReturnType<typeof linearCentre> = linearCentre(second, shape.transform.position, start, end);
  if (a === null || b === null) return null;
  const index: number = second.passed(start);
  const from: ITraveller.IStop = second.stops[Math.max(index, 0)]!;
  const to: ITraveller.IStop | undefined = index < 0 ? undefined : second.stops[index + 1];
  if (shape.kind !== "sphere" && to && start < end) {
    const keys = ["x", "y", "z", "w"] as const;
    if (!keys.every((key) => from.rotation[key] === to.rotation[key]) &&
        !keys.every((key) => from.rotation[key] === -to.rotation[key])) return null;
  }
  const relative = (side: 0 | 1): readonly IMotionKeyFraction[] => {
    const delta: IMotionKeyFraction[] = a[side].map((x, i) => subtractMotionKeyFractions(x, b[side][i]!));
    return shape.kind === "sphere" ? delta
      : rotateFractions(shape.transform.rotation, rotateFractions(from.rotation, delta, true), true);
  };
  const position: readonly IMotionKeyFraction[] = relative(0);
  const axes = ["x", "y", "z"] as const;
  return {
    position,
    motion: relative(1).map((x, i) => subtractMotionKeyFractions(x, position[i]!)),
    extents: shape.kind === "sphere" ? null : axes.map((axis) => shape.kind === "box"
      ? toMotionKeyFraction(shape.halfExtents[axis]) : axis === "y" ? toMotionKeyFraction(shape.halfLength) : MOTION_KEY_ZERO),
    radii: addMotionKeyFractions(toMotionKeyFraction(own.source.radius), shape.kind === "box" ? MOTION_KEY_ZERO : toMotionKeyFraction(shape.radius)),
  };
}

interface ITrack {
  readonly position: readonly IMotionKeyFraction[];
  readonly motion: readonly IMotionKeyFraction[];
  readonly extents: readonly IMotionKeyFraction[] | null;
  readonly radii: IMotionKeyFraction;
}
