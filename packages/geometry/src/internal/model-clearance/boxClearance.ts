import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  addMotionKeyFractions as add,
  toMotionKeyFraction as fraction,
  multiplyMotionKeyFractions as mul,
  roundMotionKeyFraction as round,
  subtractMotionKeyFractions as sub,
  type IMotionKeyFraction as F,
} from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "../model-sweep/ISweepRoot";
import { prepareBoxSweep } from "../model-sweep/prepareBoxSweep";
import type { GjkEnclosure } from "../physical-shape/gjk/GjkEnclosure";
import type { IGjkInterval } from "../physical-shape/gjk/IGjkInterval";
import { identity } from "../rigid-transforms/transform";

// For zero gap use the model slide's exact face and edge axes. Enclose
// each rotated box by its circumradius so rounding a corner cannot clip
// a grazing contact before the exact sweep sees it.
export function boxClearance(
  moving: IAutoMoviePhysicalShapeBox, fixed: IAutoMoviePhysicalShapeBox,
  direction: IAutoMovieVector3, math: GjkEnclosure,
): IGjkInterval | null {
  const key: "x" | "y" | "z" = Math.abs(direction.x) >= Math.max(Math.abs(direction.y), Math.abs(direction.z))
    ? "x"
    : Math.abs(direction.y) >= Math.abs(direction.z)
      ? "y"
      : "z";
  const radius = ({ halfExtents: v }: IAutoMoviePhysicalShapeBox): number => math.normUpperExact(
    v.x,
    v.y,
    v.z,
  );
  const sign: number = Math.sign(direction[key]);
  const a: number = sign * moving.transform.position[key];
  const b: number = sign * fixed.transform.position[key];
  const reach: number = math.addUpper(radius(moving), radius(fixed));
  const [end, start]: IGjkInterval = math.divide(
    [
      math.addLower(math.addLower(b, -a), -reach),
      math.addUpper(math.addUpper(b, -a), reach),
    ],
    [Math.abs(direction[key]), Math.abs(direction[key])],
  );
  const hit: ISweepRoot | null = prepareBoxSweep(identity(), { direction, unit: "m" }, start, end)(
    moving,
    fixed,
  );
  if (!hit) return null;
  if (!hit.exact)
    throw new RangeError(`Unresolved box contact fraction in [${hit.low}, ${hit.high}]`);
  const travel: F = add(
    fraction(start),
    mul(hit.exact, sub(fraction(end), fraction(start))),
  );
  return [round(travel, -1), round(travel, 1)];
}
