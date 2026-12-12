import type { IHandover as IStationarySeatAdmissionHandover } from "../../locomotion/stationary-seat-admission/IHandover";
import type { IHumanArmPreparationAbort } from "../../arm-pose-planning/IHumanArmPreparationAbort";
import type { IMountHandover } from "../../rider-placement/mount-transfers/IMountHandover";

export interface IHandover
  extends
    IMountHandover,
    IHumanArmPreparationAbort,
    IStationarySeatAdmissionHandover {}
