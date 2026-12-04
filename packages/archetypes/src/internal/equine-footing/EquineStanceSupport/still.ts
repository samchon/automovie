import * as EquineBodyPose from "../../equine-body-placement/EquineBodyPose";
import type { IState } from "../EquineStanceRows";

import { placed } from "./placed";

/**
 * The stance standing still in a state. It lives below the row dispatcher
 * so the rows it dispatches to read it without importing the dispatcher.
 * Parameter state: The state.
 * Returns: Every hoof on its anchor under the state's trunk.
 */
export function still(state: IState): EquineBodyPose.IGoal {
  return {
    trunk: state.trunk,
    limbs: placed(state.anchors),
  };
}
