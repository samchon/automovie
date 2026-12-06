import type { IOneFootLanding } from "./IOneFootLanding";
import type { IOneFootRebound } from "./IOneFootRebound";
import type { IOneFootTakeoff } from "./IOneFootTakeoff";

/** A single displayed support: a take-off, a rebound or a landing. */
export type IOneFootSupport = IOneFootTakeoff | IOneFootRebound | IOneFootLanding;
