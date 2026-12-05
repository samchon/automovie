import type { IAutoMovieMotionGoal } from "../index";

type HookGoal<Goal extends IAutoMovieMotionGoal<"hook">> = Goal;

export type AcceptsEntityRoot = HookGoal<{
  effector: "hook";
  target: { type: "root"; entity: "cargo" };
}>;
