import { type IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { ProjectileRoundContactExactVector } from "./ProjectileRoundContactExactVector";
import type { ProjectileRoundContactQuadraticPath } from "./ProjectileRoundContactQuadraticPath";

export interface IProjectileRoundContactRoundEdge {
  readonly path: ProjectileRoundContactQuadraticPath;
  readonly axis: ProjectileRoundContactExactVector;
  readonly squaredLength: IMotionKeyFraction;
}
