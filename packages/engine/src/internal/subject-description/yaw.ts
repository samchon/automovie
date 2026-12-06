import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";

/*
 * World up, the axis an instance set's heading turns about.
 */
export const yaw = prepareAxisAngle({ x: 0, y: 1, z: 0 });
