import type { IAutoMovieSkinRig } from "@automovie/interface";

/** Resolved rig binding and rest-pose world matrices for an external glTF appearance. */
export interface IResolvedExternalRig {
  readonly externalRig: IAutoMovieSkinRig | null;
  readonly nodeToLink: ReadonlyMap<number, string>;
  readonly rigWorldMatrices: ReadonlyMap<string, number[]>;
  readonly skinRestMatrices: ReadonlyMap<string, number[]>;
}
