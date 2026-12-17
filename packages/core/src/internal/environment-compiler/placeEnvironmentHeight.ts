import type {
  IAutoMovieHeightRule,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";

/**
 * The same height rule in an upright world frame, of the same kind.
 *
 * @returns The rule, or `null` for a lattice under a turned frame, which no
 *   lattice along the world's axes states.
 */
export function placeEnvironmentHeight(
  rule: IAutoMovieHeightRule,
  frame: IAutoMovieTransform,
): IAutoMovieHeightRule | null {
  const { translation, rotation } = frame;
  switch (rule.kind) {
    case "constant":
      return { kind: "constant", value: rule.value + translation.y };
    case "plane": {
      const slope: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        rotation,
        { x: rule.slopeX, y: 0, z: rule.slopeZ },
      );
      return {
        kind: "plane",
        originHeight:
          rule.originHeight +
          translation.y -
          slope.x * translation.x -
          slope.z * translation.z,
        slopeX: slope.x,
        slopeZ: slope.z,
      };
    }
    case "heightfield":
      return rotation.y === 0
        ? {
            ...rule,
            originX: rule.originX + translation.x,
            originZ: rule.originZ + translation.z,
            samples: rule.samples.map(
              (height: number): number => height + translation.y,
            ),
          }
        : null;
  }
}
