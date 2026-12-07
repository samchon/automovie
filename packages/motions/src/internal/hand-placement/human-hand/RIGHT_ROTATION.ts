import { prepareHumanHandAlignment } from "../../hand-kinematics/prepareHumanHandAlignment";

/**
 * Canonical right rest directions; no world frame or result is retained.
 */
export const RIGHT_ROTATION: ReturnType<typeof prepareHumanHandAlignment> =
  prepareHumanHandAlignment({
    normal: { x: -1, y: 0, z: 0 },
    forward: { x: 0, y: -1, z: 0 },
  });
