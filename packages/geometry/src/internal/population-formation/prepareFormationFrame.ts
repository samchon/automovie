import type {
  IAutoMovieFormationMotionState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { IFormationFrame } from "./IFormationFrame";

export function prepareFormationFrame(
  anchor: IAutoMovieVector3,
  baseFacingDeg: number,
): {
  local: (point: IAutoMovieVector3) => IAutoMovieVector3;
  at: (motion: IAutoMovieFormationMotionState) => IFormationFrame;
} {
  const baseRadians: number = (baseFacingDeg * Math.PI) / 180;
  const baseCosine: number = Math.cos(baseRadians);
  const baseSine: number = Math.sin(baseRadians);
  const local = (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const deltaX: number = point.x - anchor.x;
    const deltaZ: number = point.z - anchor.z;
    return {
      x: deltaX * baseCosine - deltaZ * baseSine,
      y: point.y,
      z: deltaX * baseSine + deltaZ * baseCosine,
    };
  };
  const at = (motion: IAutoMovieFormationMotionState): IFormationFrame => {
    const radians: number =
      ((baseFacingDeg + motion.facingOffsetDeg) * Math.PI) / 180;
    const cosine: number = Math.cos(radians);
    const sine: number = Math.sin(radians);
    const level: IFormationFrame = {
      point: (point): IAutoMovieVector3 => {
        const localX: number = point.x * motion.spacingScale.lateral;
        const localZ: number = point.z * motion.spacingScale.depth;
        return {
          x: anchor.x + motion.translation.x + localX * cosine + localZ * sine,
          y: point.y + motion.translation.y,
          z: anchor.z + motion.translation.z - localX * sine + localZ * cosine,
        };
      },
      offset: (offset): IAutoMovieVector3 => ({
        x: offset.x * cosine + offset.z * sine,
        y: offset.y,
        z: -offset.x * sine + offset.z * cosine,
      }),
    };
    const tilt: IAutoMovieFormationMotionState["tilt"] = motion.tilt;
    if (tilt === undefined) return level;
    const pivot: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      anchor,
      motion.translation,
    );
    return {
      point: (point): IAutoMovieVector3 =>
        AutoMovieGeometryVector3.add(
          pivot,
          AutoMovieGeometryQuaternion.rotateVector(
            tilt,
            AutoMovieGeometryVector3.subtract(level.point(point), pivot),
          ),
        ),
      offset: (offset): IAutoMovieVector3 =>
        AutoMovieGeometryQuaternion.rotateVector(tilt, level.offset(offset)),
    };
  };
  return { local, at };
}
