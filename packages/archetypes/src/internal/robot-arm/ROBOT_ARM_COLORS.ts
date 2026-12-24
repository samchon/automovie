import type { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";

/** The authored colours of an arm; none was measured. */
export const ROBOT_ARM_COLORS: Readonly<
  Record<AutoMovieArchetypeRobotArm.Colored, string>
> = {
  links: "#e0861f",
  joints: "#2f3338",
  fingers: "#b9bcc2",
};
