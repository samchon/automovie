import type {
  AutoMovieHumanoidBone,
  IAutoMovieExternalMotionNodeInspection,
} from "@automovie/interface";

import { HUMANOID_RIG } from "../internal/gltf/rig/HUMANOID_RIG";
import { humanoidBoneOfName } from "../internal/gltf/rig/humanoidBoneOfName";
import { bindJointNames } from "../internal/joint-names/bindJointNames";
import { proposeJoints } from "../internal/joint-names/proposeJoints";
import { resolveJointName } from "../internal/joint-names/resolveJointName";
import type { IAutoMovieJointMapping } from "./IAutoMovieJointMapping";
import type { IAutoMovieJointRig } from "./IAutoMovieJointRig";

/** Finds which nodes of a file are which joints of any body. */
export namespace AutoMovieIngestJoints {
  /**
   * Binds joints by exact node names that the caller states.
   *
   * @param nodes Nodes of the file.
   * @param mapping Node name and joint of each pair.
   * @returns The pairs, and every entry or node that gave none.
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

  /**
   * Matches single node names to joints, for a loaded model of which no tree is at hand.
   *
   * A requested joint's own name comes first, then what `jointOf` reads.
   *
   * @param joints Joints of the target rig, of any body, in priority order.
   * @param jointOf Reads other names of the joints. Common names of human bones by
   *   default, which another body replaces with its own.
   * @returns A resolver restricted to the requested joints.
   */
  export function resolver<Joint extends string>(
    joints: readonly Joint[],
    jointOf: (name: string) => string | undefined = humanoidBoneOfName,
  ): (name: string) => Joint | undefined {
    return resolveJointName(joints, jointOf);
  }

  /** The human body with the names that common authoring tools give it. */
  export const humanoid: IAutoMovieJointRig<AutoMovieHumanoidBone> = HUMANOID_RIG;
}
