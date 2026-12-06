import type {
  IAutoMovieFormationPlacement,
  IAutoMovieGroundQueryPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILocalFormationPoint } from "./ILocalFormationPoint";

export function prepareWorldFormationPoint(
  formation: IAutoMovieFormationPlacement,
  relief: (point: IAutoMovieGroundQueryPoint) => number,
): (point: ILocalFormationPoint) => IAutoMovieVector3 {
  const radians: number = (formation.facingDeg * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  return (point) => {
    const x: number = formation.anchor.x + point.x * cosine + point.z * sine;
    const z: number = formation.anchor.z - point.x * sine + point.z * cosine;
    return { x, y: formation.anchor.y + relief({ x, z }), z };
  };
}
