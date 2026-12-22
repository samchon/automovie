import type { IRead } from "./IRead";

export interface IFrame {
  readonly reads: IRead[];
  durability: number;
  changed: number;
  untracked: boolean;
  restored?: boolean;
  cycleHeads?: Set<string>;
}
