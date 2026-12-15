import type {
  IAutoMovieJointAxes,
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCoreDefaultJointAxes } from "../../kinematics/joint/AutoMovieCoreDefaultJointAxes";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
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
    position: AutoMovieCoreVector3.copy(link.rest.position),
    rotation: AutoMovieCoreQuaternion.normalize(link.rest.rotation),
  };
  const inverseRest: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    rest.rotation,
  );
  const axes: IAutoMovieJointAxes =
    link.axes ?? AutoMovieCoreDefaultJointAxes;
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
        ? AutoMovieCoreVector3.copy(axes.flexion)
        : null,
    project,
    child: (
      parent: IAutoMovieRigidTransform,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieRigidTransform => ({
      position: AutoMovieCoreVector3.add(
        parent.position,
        AutoMovieCoreQuaternion.rotateVector(parent.rotation, rest.position),
      ),
      rotation: AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.multiply(parent.rotation, rest.rotation),
          rotation,
        ),
      ),
    }),
    spun: (
      parent: IAutoMovieRigidTransform,
      rotation: IAutoMovieQuaternion,
      world: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      const placed: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        parent.rotation,
        rest.rotation,
      );
      return project(
        AutoMovieCoreQuaternion.normalize(
          AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreQuaternion.multiply(
              inverseRest,
              AutoMovieCoreQuaternion.inverse(parent.rotation),
            ),
            AutoMovieCoreQuaternion.multiply(
              world,
              AutoMovieCoreQuaternion.multiply(placed, rotation),
            ),
          ),
        ),
      );
    },
  };
}
