import type {
  IAutoMovieHeightRule,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";

/**
 * The same height rule in an upright world frame, of the same kind.
 *
 * @returns The rule, or `null` for a lattice or graded ground under a turned
 *   frame, which lie along the world's axes.
 */
export function placeEnvironmentHeight(
  rule: IAutoMovieHeightRule,
  frame: IAutoMovieTransform,
): IAutoMovieHeightRule | null {
  const { translation, rotation } = frame;
  switch (rule.kind) {
    case "constant":
      return { kind: "constant", value: rule.value + translation.y };
    case "plane":
      return placePlane(rule, frame);
    case "graded": {
      if (rotation.y !== 0) return null;
      const { x, z } = translation;
      const { relief } = rule;
      return {
        ...rule,
        extent: { ...rule.extent, x: rule.extent.x + x, z: rule.extent.z + z },
        relief:
          relief.kind === "plane"
            ? placePlane(relief, frame)
            : {
                ...relief,
                originX: relief.originX + x,
                originZ: relief.originZ + z,
                mean: relief.mean + translation.y,
              },
        beds: rule.beds.map(
          (bed: IAutoMovieHeightRule.IBed): IAutoMovieHeightRule.IBed => ({
            ...bed,
            polygon: bed.polygon.map(
              (
                corner: IAutoMovieHeightRule.IBedCorner,
              ): IAutoMovieHeightRule.IBedCorner => ({
                x: corner.x + x,
                z: corner.z + z,
              }),
            ),
            height: placePlane(bed.height, frame),
          }),
        ),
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

/** The same plane in an upright world frame. */
function placePlane(
  plane: IAutoMovieHeightRule.IPlane,
  { translation, rotation }: IAutoMovieTransform,
): IAutoMovieHeightRule.IPlane {
  const slope: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    { x: plane.slopeX, y: 0, z: plane.slopeZ },
  );
  return {
    kind: "plane",
    originHeight:
      plane.originHeight +
      translation.y -
      slope.x * translation.x -
      slope.z * translation.z,
    slopeX: slope.x,
    slopeZ: slope.z,
  };
}
