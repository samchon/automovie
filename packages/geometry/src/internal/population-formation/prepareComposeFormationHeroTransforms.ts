import type {
  IAutoMovieFormationMotionState,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { UP } from "../vectors/vector3/UP";
import { prepareFormationFrame } from "./prepareFormationFrame";
import { prepareFormationTurn } from "./prepareFormationTurn";

/** Compose the heroes of one population, sharing its frame and turn at each state. */
export function prepareComposeFormationHeroTransforms(
  bases: readonly IAutoMovieTransform[],
  anchor: IAutoMovieVector3,
  baseFacingDeg: number = 0,
): (
  motion: IAutoMovieFormationMotionState,
) => (index: number, source: IAutoMovieTransform) => IAutoMovieTransform {
  const frame = prepareFormationFrame(anchor, baseFacingDeg);
  const yaw = AutoMovieGeometryQuaternion.prepareAxisAngle(UP);
  const slots = bases.map(({ translation }) => ({
    rest: { ...translation },
    local: frame.local(translation),
  }));
  return (motion) => {
    const { point } = frame.at(motion);
    const turn: IAutoMovieQuaternion = prepareFormationTurn(motion, yaw);
    return (index, source): IAutoMovieTransform => {
      const { rest, local } = slots[index]!;
      const at: IAutoMovieVector3 = point(local);
      return {
        translation: {
          x: at.x + (source.translation.x - rest.x),
          y: at.y + (source.translation.y - rest.y),
          z: at.z + (source.translation.z - rest.z),
        },
        rotation: AutoMovieGeometryQuaternion.multiply(turn, source.rotation),
        scale: { ...source.scale },
      };
    };
  };
}
