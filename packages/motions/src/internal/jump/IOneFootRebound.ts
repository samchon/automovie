import type { IOneFootPush } from "./IOneFootPush";

/** A one-foot rebound from an incoming flight. */
export interface IOneFootRebound extends IOneFootPush {
  type: "rebound";
}
