import type { IAutoMovieProfileBinding } from "../../../core/IAutoMovieProfileBinding";
import type { IAutoMovieRestFrame } from "../../../pose/IAutoMovieRestFrame";
import type { IAutoMovieJointAxes } from "../../../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieSkeleton } from "../../../skeleton/IAutoMovieSkeleton";
import type { IAutoMovieMotion } from "../../schedule/IAutoMovieMotion";
import type { IAutoMovieRetargetContactProps } from "./IAutoMovieRetargetContactProps";

/**
 * Input for {@link retargetHumanoidMotion}. Clinical joint values remain
 * degrees. Root translation and contacts scale between the rigs' model units;
 * their authored quaternion facing is retained. Inputs are borrowed and must
 * remain unchanged while the operation runs.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieHumanoidRetargetProps {
  /** Clip authored on `source`. */
  motion: IAutoMovieMotion;

  /** Skeleton the clip was authored against. */
  source: IAutoMovieSkeleton;

  /** Skeleton the clip should play on. */
  target: IAutoMovieSkeleton;

  /** Optional source profile binding carrying semantic slot -> node ids. */
  sourceBinding?: IAutoMovieProfileBinding;

  /** Optional target profile binding carrying semantic slot -> node ids. */
  targetBinding?: IAutoMovieProfileBinding;

  /**
   * Optional source clinical axes; defaults to the humanoid table, under any
   * axes the source bones declare.
   */
  sourceJointAxes?: Partial<Record<string, IAutoMovieJointAxes>>;

  /**
   * Optional target clinical axes; defaults to the humanoid table, under any
   * axes the target bones declare.
   */
  targetJointAxes?: Partial<Record<string, IAutoMovieJointAxes>>;

  /** Optional source rest frames; defaults to the humanoid table. */
  sourceRestFrames?: Partial<
    Record<string, IAutoMovieRestFrame>
  >;

  /** Optional target rest frames; defaults to the humanoid table. */
  targetRestFrames?: Partial<
    Record<string, IAutoMovieRestFrame>
  >;

  /** Extra bones, such as a reach end effector, that must exist on both rigs. */
  requiredBones?: readonly string[];

  /**
   * Explicit root translation scale. Omitted means the target's rest hips height
   * over the source's, each above Y = 0 or above the rig's lowest bone when that
   * lies lower.
   */
  rootScale?: number;

  /**
   * Contact policy for the contact-preserving pass. Omitted runs the pass with
   * humanoid legs and no declared hand contact.
   */
  contacts?: IAutoMovieRetargetContactProps;

  /** Optional id for the retargeted clip. */
  id?: string;
}
