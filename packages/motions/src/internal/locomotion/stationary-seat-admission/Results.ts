import type { IAdmission as IStationarySeatAdmissionAdmission } from "./IAdmission";

/**
 * Recorded seated admissions by command ordinal.
 */
export type Results = readonly (IStationarySeatAdmissionAdmission | undefined)[];
