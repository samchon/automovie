import type { IHumanContactFieldTask } from "./IHumanContactFieldTask";

/** Shared rest geometry and independent region tasks for field fitting. */
export interface IHumanContactFitInput {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number>;
  readonly tasks: readonly IHumanContactFieldTask[];
}
