import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBearing } from "../human-support/IBearing";
import type { prepareStanceShin } from "./prepareStanceShin";

export interface IStanceTask {
  readonly bearing: IBearing;
  /** A new floor contact has a known plane and no horizontal station yet. */
  readonly target?: Frame;
  /** A swinging limb reaches its apex without adding to the support hull. */
  readonly moving?: boolean;
  /** A body-local goal follows the other chain and carries no external load. */
  readonly relative?: { bone: Bone; frame: Frame };
  /** Preserve the planted sole heading or align the fingers along a braced thigh. */
  readonly tangent?: Vector | "relative";
  /** Ground knees use the measured shank exterior and its planted boundary. */
  readonly shin?: NonNullable<ReturnType<typeof prepareStanceShin>>;
  readonly patch?: readonly Vector[];
}
