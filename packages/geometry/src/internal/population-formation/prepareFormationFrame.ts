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
  const local = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 =>
    back({ x: x - anchor.x, y, z: z - anchor.z });
  const at = (motion: IAutoMovieFormationMotionState): IFormationFrame => {
    const turn = prepareRotateFormationLocalOffset(
      baseFacingDeg + motion.facingOffsetDeg,
    );
    const level: IFormationFrame = {
      point: (point): IAutoMovieVector3 => {
        const { x, y, z }: IAutoMovieVector3 = turn({
          x: point.x * motion.spacingScale.lateral,
          y: point.y,
          z: point.z * motion.spacingScale.depth,
        });
        return {
          x: anchor.x + motion.translation.x + x,
          y: y + motion.translation.y,
          z: anchor.z + motion.translation.z + z,
        };
      },
      offset: turn,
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
