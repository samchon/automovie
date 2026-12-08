import type {
  IAutoMovieJointAxes,
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { ILink as ILinkInternal } from "./ILink";
import { prepareProject } from "./prepareProject";
import { reachOf } from "./reachOf";

/**
 * Prepare one link: its frame from its parent's, its rest placement and its
 * articulation, and that articulation after a world rotation about the link's
 * own origin, held within its limit (the world turn conjugated into the link's
 * placed frame).
 */
export function prepareLink(link: IAutoMovieMotionChain.ILink): ILinkInternal {
  const { limit }: IAutoMovieMotionChain.ILink = link;
  const rest: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.copy(link.rest.position),
    rotation: AutoMovieEngineQuaternion.normalize(link.rest.rotation),
  };
  const inverseRest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    rest.rotation,
  );
  const axes: IAutoMovieJointAxes =
    link.axes ?? AutoMovieEngineDefaultJointAxes;
  const project: (q: IAutoMovieQuaternion) => IAutoMovieQuaternion =
    prepareProject(limit, axes);
  return {
    rest,
    reach: reachOf(link),
    // A hinge is a clinical limit that flexes and neither abducts nor twists.
    hinge:
      limit.type === "clinical" &&
      limit.constraint.flexion !== null &&
      limit.constraint.abduction === null &&
      limit.constraint.twist === null
        ? AutoMovieEngineVector3.copy(axes.flexion)
        : null,
    project,
    child: (
      parent: IAutoMovieRigidTransform,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieRigidTransform => ({
      position: AutoMovieEngineVector3.add(
        parent.position,
        AutoMovieEngineQuaternion.rotateVector(parent.rotation, rest.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(parent.rotation, rest.rotation),
          rotation,
        ),
      ),
    }),
    spun: (
      parent: IAutoMovieRigidTransform,
      rotation: IAutoMovieQuaternion,
      world: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      const placed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        parent.rotation,
        rest.rotation,
      );
      return project(
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(
              inverseRest,
              AutoMovieEngineQuaternion.inverse(parent.rotation),
            ),
            AutoMovieEngineQuaternion.multiply(
              world,
              AutoMovieEngineQuaternion.multiply(placed, rotation),
            ),
          ),
        ),
      );
    },
  };
}
