import type { IHumanSkinContactFieldTask } from "./IHumanSkinContactFieldTask";

/** Shared rest geometry and independent region tasks for CLI worker field fitting. */
export interface IHumanSkinContactFitInput {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number>;
  readonly tasks: readonly IHumanSkinContactFieldTask[];
}
