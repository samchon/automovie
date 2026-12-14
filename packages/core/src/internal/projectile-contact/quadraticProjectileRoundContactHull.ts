import {
  addMotionKeyFractions,
  maxMotionKeyFraction,
  minMotionKeyFraction,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IProjectileRoundContactProjectionHull } from "./IProjectileRoundContactProjectionHull";
import type { ProjectileRoundContactQuadratic } from "./ProjectileRoundContactQuadratic";
import { evaluateProjectileRoundContact } from "./evaluateProjectileRoundContact";

/** Bound feature coordinates across the isolated binary64 root enclosure. */
export function quadraticProjectileRoundContactHull(
  path: ProjectileRoundContactQuadratic,
  start: IMotionKeyFraction,
  end: IMotionKeyFraction,
): IProjectileRoundContactProjectionHull {
  const a: IMotionKeyFraction = evaluateProjectileRoundContact(path, start);
  const b: IMotionKeyFraction = evaluateProjectileRoundContact(path, end);
  const slope: IMotionKeyFraction = addMotionKeyFractions(
    path[1],
    scaleMotionKeyFraction(multiplyMotionKeyFractions(path[2], start), 2n),
  );
  const middle: IMotionKeyFraction = addMotionKeyFractions(
    a,
    scaleMotionKeyFraction(
      multiplyMotionKeyFractions(slope, subtractMotionKeyFractions(end, start)),
      1n,
      2n,
    ),
  );
  return {
    low: minMotionKeyFraction(a, minMotionKeyFraction(middle, b)),
    high: maxMotionKeyFraction(a, maxMotionKeyFraction(middle, b)),
  };
}
