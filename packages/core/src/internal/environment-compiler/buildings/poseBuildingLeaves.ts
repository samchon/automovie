import type {
  IAutoMoviePanelValue,
  IAutoMovieTransform,
  IAutoMovieTravelMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compose } from "../../rigid-transforms/transform/compose";
import { identity } from "../../rigid-transforms/transform/identity";
import { of } from "../../rigid-transforms/transform/of";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { identity as unturned } from "../../rotation/quaternion/identity";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IBuildingLeaf } from "./IBuildingLeaf";

/**
 * Where the leaves of a model stand at the given travels, in its own frame.
 *
 * @param leaves The leaves, each after the one that carries it.
 * @param values Their travels, radians or metres.
 * @returns The frame of each leaf by its joint.
 */
export function poseBuildingLeaves(
  leaves: readonly IBuildingLeaf[],
  values: readonly IAutoMoviePanelValue[],
): ReadonlyMap<string, IAutoMovieTransform> {
  const frames: Map<string, IAutoMovieTransform> = new Map();
  for (const { joint, parent, origin, motion } of leaves) {
    const above: IAutoMovieVector3 | undefined = leaves.find(
      (leaf): boolean => leaf.joint === parent,
    )?.origin;
    const rest: IAutoMovieTransform = of(
      {
        x: origin.x - (above?.x ?? 0),
        y: origin.y - (above?.y ?? 0),
        z: origin.z - (above?.z ?? 0),
      },
      unturned(),
    );
    const value: number = values.find(({ panel }): boolean => panel === joint)!
      .value;
    frames.set(
      joint,
      compose(
        compose(parent === null ? identity() : frames.get(parent)!, rest),
        move(motion, value),
      ),
    );
  }
  return frames;
}

/** The displacement of a leaf in its own frame at a travel. */
function move(motion: IAutoMovieTravelMotion, value: number): IAutoMovieTransform {
  if (motion.kind === "prismatic")
    return of(
      {
        x: motion.axis.x * value,
        y: motion.axis.y * value,
        z: motion.axis.z * value,
      },
      unturned(),
    );
  const { axis, pivot } = motion;
  const rotation = axisAngle(axis, value / DEG2RAD);
  const turned: IAutoMovieVector3 = rotateVector(rotation, pivot);
  return of(
    { x: pivot.x - turned.x, y: pivot.y - turned.y, z: pivot.z - turned.z },
    rotation,
  );
}
