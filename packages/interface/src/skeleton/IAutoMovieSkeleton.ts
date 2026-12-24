import type { IAutoMovieBone } from "./IAutoMovieBone";
import type { IAutoMovieHelperBone } from "./IAutoMovieHelperBone";
import type { IAutoMovieHelperDriver } from "./IAutoMovieHelperDriver";
import type { IAutoMovieHelperFloor } from "./IAutoMovieHelperFloor";
import type { IAutoMovieJointFollow } from "./IAutoMovieJointFollow";
import type { IAutoMovieJointSumLimit } from "./IAutoMovieJointSumLimit";
import type { IAutoMovieJointTurn } from "./IAutoMovieJointTurn";

/**
 * A normalized humanoid skeleton: the rig a pose or motion targets.
 *
 * Bone identities, hierarchy, rest transforms and declared ROM define the
 * target of pose and motion channels. Closed humanoid names support shared
 * addressing, but retargeting also needs an admitted mapping and compatible
 * rest basis; this record does not guarantee arbitrary-avatar portability.
 *
 * Generated rigs and admitted glTF, GLB or VRM imports share this shape. The
 * ingest suffix gate admits those containers; no FBX path exists.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMovieSkeleton {
  /** Stable id so poses, motions, and scene nodes can cite this rig. */
  id: string;

  /**
   * Nonempty unique bone records with hierarchy, rest pose and ROM. Model
   * admission requires exactly one parent-null root reaching every bone; this
   * gate does not require hips specifically.
   *
   * @minItems 1
   */
  bones: IAutoMovieBone[];

  /**
   * Limits that several joints share. Omitted, none. The figures of a person
   * state theirs.
   */
  sumLimits?: IAutoMovieJointSumLimit[];

  /**
   * Joints that turn along when the segment they carry is raised. Omitted, none.
   * The figures of a person state theirs. A pose is completed with them where a
   * caller asks for it, before it is clamped or judged.
   */
  follows?: IAutoMovieJointFollow[];

  /**
   * Angles of a joint that come with another angle of the same joint. Omitted,
   * none. A pose is completed with them as with `follows`.
   */
  turns?: IAutoMovieJointTurn[];

  /**
   * Helper joints a pose moves beyond the humanoid bones, such as tongue
   * segments and eyelids, each after the helper it rides. Omitted, none.
   */
  helpers?: IAutoMovieHelperBone[];

  /**
   * Pose-space drivers that add helper articulations interpolated over a
   * humanoid bone's rotation, each naming only helpers in `helpers`.
   * Omitted, none.
   */
  drivers?: IAutoMovieHelperDriver[];

  /**
   * Floors that helpers rest on and never pass, each naming only helpers in
   * `helpers`. Omitted, none.
   */
  floors?: IAutoMovieHelperFloor[];
}
