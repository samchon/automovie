import type { IHumanSkinContactBakeContext } from "../IHumanSkinContactBakeContext";

/** Bind the shared surface and contact jobs for subsequent samples. */
export interface IInitBakeRequest {
  readonly type: "init-bake";
  readonly batchId: number;
  readonly context: IHumanSkinContactBakeContext;
}
