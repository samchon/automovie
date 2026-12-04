import { IAutoMovieCopyDriver, IAutoMovieDrivenDriver } from "@automovie/interface";

/*
 * The two channel-space drivers this pass resolves (no world transform needed).
 */
export type ValueDriver = IAutoMovieCopyDriver | IAutoMovieDrivenDriver;
