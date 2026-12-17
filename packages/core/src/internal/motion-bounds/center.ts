import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { vectorOverflows } from "../motion-validation/vectorOverflows";
import type { FractionVector } from "./FractionVector";
import type { Scalar } from "./Scalar";
import { addScaled } from "./addScaled";
import { cross } from "./cross";
import { dot } from "./dot";
import { vector } from "./vector";

export function center(
  pose: IAutoMovieRigidTransform,
  offset: FractionVector,
): FractionVector | undefined {
  const q: IAutoMovieQuaternion = pose.rotation;
  if (
    vectorOverflows(pose.position) ||
    vectorOverflows(q) ||
    Math.abs(q.w) === Infinity
  )
    return undefined;
  const u: FractionVector = vector(q);
  const w: Scalar = toMotionKeyFraction(q.w);
  const uu: Scalar = dot(u, u);
  const ww: Scalar = multiplyMotionKeyFractions(w, w);
  const norm: Scalar = addMotionKeyFractions(uu, ww);
  if (norm.numerator === 0n) return undefined;
  if (offset.every((p: Scalar): boolean => p.numerator === 0n))
    return vector(pose.position);
  // Expand q * (0,p) * conjugate(q) / dot(q,q) to keep the represented
  // orientation and authored local offset exact through center construction.
  const radial: Scalar = divideMotionKeyFractions(
    subtractMotionKeyFractions(ww, uu),
    norm,
  );
  const parallel: Scalar = divideMotionKeyFractions(
    scaleMotionKeyFraction(dot(u, offset), 2n),
    norm,
  );
  const perpendicular: Scalar = divideMotionKeyFractions(
    scaleMotionKeyFraction(w, 2n),
    norm,
  );
  return addScaled(
    addScaled(addScaled(vector(pose.position), offset, radial), u, parallel),
    cross(u, offset),
    perpendicular,
  );
}
