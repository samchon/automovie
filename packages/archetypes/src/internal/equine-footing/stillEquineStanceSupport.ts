import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";

import { placedEquineStanceSupport } from "./placedEquineStanceSupport";

/**
 * The stance standing still in a state. It lives below the row dispatcher
 * so the rows it dispatches to read it without importing the dispatcher.
 * Parameter state: The state.
 * Returns: Every hoof on its anchor under the state's trunk.
 */
export function stillEquineStanceSupport(state: IEquineStanceRowsState): IEquineBodyPoseGoal {
  return {
    trunk: state.trunk,
    limbs: placedEquineStanceSupport(state.anchors),
  };
}
