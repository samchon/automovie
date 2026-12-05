import type { IPath as IStationarySeatAdmissionPath } from "./IPath";

export interface IStage {
  earlier: IStationarySeatAdmissionPath | undefined;
  remember(path: IStationarySeatAdmissionPath): void;
}
