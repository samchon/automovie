import type { IBundleState } from "./IBundleState";

/** What a kept bundle record stores beside its script. */
export interface IKeptBundleRecord extends IBundleState {
  readonly version: 1;
  readonly script: string;
  readonly identity: string;
  readonly seal: string;
}
