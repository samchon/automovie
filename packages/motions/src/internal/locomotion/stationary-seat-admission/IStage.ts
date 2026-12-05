import type { IPath as IStationarySeatAdmissionPath } from "./IPath";

/**
 * A command's slot in a seated admission handover: the earlier path for equal inputs, and its writer.
 */
export interface IStage {
  earlier: IStationarySeatAdmissionPath | undefined;
  remember(path: IStationarySeatAdmissionPath): void;
}
