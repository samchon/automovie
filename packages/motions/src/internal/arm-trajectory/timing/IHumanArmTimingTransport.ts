import type { IEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type { prepareBoundedHumanArmKnotRates } from "./prepareBoundedHumanArmKnotRates";

/** A transport within the evaluated path, starting at station `from`. */
export interface IHumanArmTimingTransport {
  from: number;
  placed: IEvaluation["placed"];
  bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates>;
}
