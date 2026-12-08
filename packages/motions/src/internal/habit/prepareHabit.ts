import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
} from "../../authoring";

/** A habit's task, as `AutoMovieMotionHumanBase.handToFace` takes it, and its arrival event. */
export interface IHabit {
  /** The task's parameters. */
  task: IAutoMovieMotionHumanHandToFace.IParams;

  /** The task's arrival event, decisive. */
  at: string;
}

/** Run a habit's hand-to-face task as the act's base, overlaid on the body. */
export function prepareHabit(
  context: IAutoMovieMotionHumanActionContext,
  habit: IHabit,
): IAutoMovieMotionHumanPrepared {
  const { phases, base }: IAutoMovieMotionHumanBase.IPreparedHandToFace =
    AutoMovieMotionHumanBase.handToFace(context, habit.task);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
    decisive: habit.at,
    overlay: true,
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "putDown", window: "fromRelax", blend: "smooth" },
        { target: "gesture", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
        { target: "flinch", window: "anytime", blend: "reflex" },
      ],
    }),
  });
}
