import type { ILocalFormationPoint } from "./ILocalFormationPoint";

export function blendLocalPoints(
  from: ILocalFormationPoint,
  to: ILocalFormationPoint,
  progress: number,
): ILocalFormationPoint {
  return {
    x: from.x * (1 - progress) + to.x * progress,
    z: from.z * (1 - progress) + to.z * progress,
  };
}
