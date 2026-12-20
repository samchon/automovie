import type { IInterceptClock } from "./IInterceptClock";
import type { IInterceptRequest } from "./IInterceptRequest";

export interface IInterceptBinding extends IInterceptRequest {
  readonly clock: IInterceptClock;
  readonly terminal: number;
}
