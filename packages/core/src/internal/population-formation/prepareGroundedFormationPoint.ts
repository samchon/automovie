import type {
  IAutoMovieFormationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadGroundHeight } from "../world-surface-height/prepareReadGroundHeight";
import type { ILocalFormationPoint } from "./ILocalFormationPoint";
import { prepareWorldFormationPoint } from "./prepareWorldFormationPoint";

export function prepareGroundedFormationPoint(
  formation: IAutoMovieFormationPlacement,
): (point: ILocalFormationPoint) => IAutoMovieVector3 {
  const ground = formation.ground;
  const height =
    ground === undefined || ground.length === 0
      ? undefined
      : prepareReadGroundHeight(ground);
  const datum = height?.(formation.anchor) ?? null;
  if (datum === null) {
    const radians: number = (formation.facingDeg * Math.PI) / 180;
    const cosine: number = Math.cos(radians);
    const sine: number = Math.sin(radians);
    const ax: number = formation.anchor.x;
    const ay: number = formation.anchor.y;
    const az: number = formation.anchor.z;
    return (point: ILocalFormationPoint): IAutoMovieVector3 => ({
      x: ax + point.x * cosine + point.z * sine,
      y: ay,
      z: az - point.x * sine + point.z * cosine,
    });
  }
  return prepareWorldFormationPoint(formation, (point): number => {
    const here = height!(point);
    return here === null ? 0 : here - datum;
  });
}
