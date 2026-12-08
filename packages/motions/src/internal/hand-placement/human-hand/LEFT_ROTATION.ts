import { prepareHumanHandAlignment } from "../../hand-kinematics/prepareHumanHandAlignment";

/**
 * Canonical left rest basis, inverted once at construction.
 */
export const LEFT_ROTATION: ReturnType<typeof prepareHumanHandAlignment> =
  prepareHumanHandAlignment({
    normal: { x: 1, y: 0, z: 0 },
    forward: { x: 0, y: -1, z: 0 },
  });
