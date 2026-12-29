import type { IJointLaw } from "../articulated-rig/IJointLaw";

/** Single-axis pose coupling derived from `statedRig.couplings` for `modelState` and `freedoms`. */
export interface IStatedPoseCoupling {
  readonly id: string;
  readonly leader: string;
  readonly reversible: false;
  readonly repeats?: true;
  readonly oneWay?: "greater" | "smaller";
  readonly pitch?: number;
  readonly push?: true;
  readonly rows?: readonly IJointLaw.IRow[];
  readonly ratio?: number;
}
