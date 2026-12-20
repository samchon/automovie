import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface IInterruptionRows {
  readonly source: Reader.IAction;
  readonly policy: Pick<IAutoMovieMotionHumanPrepared, "family" | "interrupts">;
  readonly cut: number;
}
