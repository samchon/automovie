import type {
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { IRequestPlan } from "./IRequestPlan";

/** The way to ask one entry, with the inline declarations that lie over it. */
export type IBinding = IAutoMovieCompilerRequest["run"] & {
  /** Entry name bound to this view. */
  readonly entry: string;

  /** Whether this view reads an immutable pin rather than the live mutable entry. */
  readonly pinned: boolean;

  /** Whether this entry view was explicitly closed. */
  isClosed(): boolean;

  /** Lay one more declaration over it. It is copied now. */
  extend(local: IAutoMovieDeclaration): IBinding;

  /** Bind a trustworthy planner-proven intermediate use plan to outermost requests of this view. */
  withPlan(plan: IRequestPlan | undefined): IBinding;
  observe: IAutoMovieCompilerRequest["observe"];
  trace: NonNullable<IAutoMovieCompilerRequest["trace"]>;

  /** State what a computation reaches as its request. */
  setOwner(owner: IAutoMovieCompilerRequest): void;
};
