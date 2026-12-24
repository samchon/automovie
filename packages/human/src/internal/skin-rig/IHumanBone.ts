import type { IAutoMovieTransform } from "@automovie/interface";

import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";

/** A bone of a person as the anatomy gives it, before it is stated as a joint of a rig. */
export interface IHumanBone {
  /** Name of the bone, unique in the skeleton. */
  bone: string;

  /** The bone that carries it, or `null` for the root. */
  parent: string | null;

  /** Its place in the parent while the skin rests, metres. The scale is one. */
  rest: IAutoMovieTransform;

  /** How far it turns by each clinical angle, or `null` for a bone without a limit. */
  constraint: IHumanJointLimits | null;

  /** Its clinical axes in its own frame at rest. */
  axes?: IHumanJointAxes;
}
