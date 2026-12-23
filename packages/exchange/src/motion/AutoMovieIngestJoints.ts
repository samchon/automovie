import type {
  AutoMovieHumanoidBone,
  IAutoMovieExternalMotionNodeInspection,
} from "@automovie/interface";

import { HUMANOID_RIG } from "../internal/gltf/rig/HUMANOID_RIG";
import { bindJointNames } from "../internal/joint-names/bindJointNames";
import { proposeJoints } from "../internal/joint-names/proposeJoints";
import type { IAutoMovieJointMapping } from "./IAutoMovieJointMapping";
import type { IAutoMovieJointRig } from "./IAutoMovieJointRig";

/** Finds which nodes of a file are which joints of any body. */
export namespace AutoMovieIngestJoints {
  /**
   * Binds joints by exact node names that the caller states.
   *
   * @param nodes Nodes of the file.
   * @param mapping Node name and joint of each pair.
   * @returns The pairs, and every name or node that gave none.
   * @throws When the mapping names a node or a joint twice.
   */
  export function bind<Joint extends string>(
    nodes: readonly Pick<IAutoMovieExternalMotionNodeInspection, "id" | "name">[],
    mapping: IAutoMovieJointMapping<Joint>,
  ): IAutoMovieJointMapping.IBinding<Joint> {
    return bindJointNames(nodes, mapping);
  }

  /**
   * Proposes joints by the conventions of a rig, for a person to confirm.
   *
   * The convention that finds the most joints in the order of the rig is used. A
   * joint that several nodes claim, and a node that equally good conventions read
   * differently, give no pair.
   *
   * @param nodes Nodes of the file with their hierarchy.
   * @param rig Joints and conventions of the body, such as {@link humanoid}.
   * @returns At most one node for each joint.
   */
  export function propose<Joint extends string>(
    nodes: readonly Pick<
      IAutoMovieExternalMotionNodeInspection,
      "id" | "name" | "parent"
    >[],
    rig: IAutoMovieJointRig<Joint>,
  ): IAutoMovieJointMapping.IPair<Joint>[] {
    return proposeJoints(nodes, rig);
  }

  /** The human body with the names that common authoring tools give it. */
  export const humanoid: IAutoMovieJointRig<AutoMovieHumanoidBone> = HUMANOID_RIG;
}
