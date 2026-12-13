import type { IFixedHumanHandover } from "../../action-preparation/IFixedHumanHandover";
import type { IHandover as IStationarySeatAdmissionHandover } from "../../locomotion/stationary-seat-admission/IHandover";
import type { IHumanArmPreparationAbort } from "../../arm-pose-planning/IHumanArmPreparationAbort";
import type { IMountHandover } from "../../rider-placement/mount-transfers/IMountHandover";

export interface IHandover
  extends
    IFixedHumanHandover,
    IMountHandover,
    IHumanArmPreparationAbort,
    IStationarySeatAdmissionHandover {}
