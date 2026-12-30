import type {
  IAutoMovieFormationMotionState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { IFormationFrame } from "./IFormationFrame";
import { prepareRotateFormationLocalOffset } from "./prepareRotateFormationLocalOffset";

export function prepareFormationFrame(
  anchor: IAutoMovieVector3,
  baseFacingDeg: number,
): {
  local: (point: IAutoMovieVector3) => IAutoMovieVector3;
  at: (motion: IAutoMovieFormationMotionState) => IFormationFrame;
} {
  const back = prepareRotateFormationLocalOffset(-baseFacingDeg);
  const { x: ax, y: ay, z: az } = anchor;
  const local = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 =>
    back({ x: x - ax, y, z: z - az });
  const at = (motion: IAutoMovieFormationMotionState): IFormationFrame => {
    const turn = prepareRotateFormationLocalOffset(
      baseFacingDeg + motion.facingOffsetDeg,
    );
    const { lateral, depth } = motion.spacingScale;
    const { x: dx, y: dy, z: dz } = motion.translation;
    const px: number = ax + dx;
    const pz: number = az + dz;
    const level = (point: IAutoMovieVector3): IAutoMovieVector3 => {
      const { x, y, z } = turn({
        x: point.x * lateral,
        y: point.y,
        z: point.z * depth,
      });
      return { x: px + x, y: y + dy, z: pz + z };
    };
    const tilt: IAutoMovieFormationMotionState["tilt"] = motion.tilt;
    if (tilt === undefined) return { point: level, offset: turn };
    const pivot: IAutoMovieVector3 = { x: px, y: ay + dy, z: pz };
    return {
      point: (point): IAutoMovieVector3 =>
        AutoMovieGeometryVector3.add(
          pivot,
          AutoMovieGeometryQuaternion.rotateVector(
            tilt,
            // Tilt relative to the pivot before adding the world translation.
            // A distant anchor can otherwise erase a small horizontal offset.
            turn({
              x: point.x * lateral,
              y: point.y - ay,
              z: point.z * depth,
            }),
          ),
        ),
      offset: (offset): IAutoMovieVector3 =>
        AutoMovieGeometryQuaternion.rotateVector(tilt, turn(offset)),
    };
  };
  return { local, at };
}
