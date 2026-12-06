import { prepareComposePreparedPose } from "../kinematics/forward-kinematics/prepareComposePreparedPose";
import type { IEditBinding } from "./IEditBinding";
import type { IEditWrite } from "./IEditWrite";

export interface IEditSchedule {
  readonly edits: readonly IEditBinding[];
  readonly writes: readonly IEditWrite[];
  readonly affected: readonly number[];
  readonly compose: ReturnType<typeof prepareComposePreparedPose> | undefined;
}
