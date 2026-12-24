import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCycle,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPhasesReaction,
  IAutoMovieMotionHumanPhasesScaled,
  IAutoMovieMotionHumanQuantity,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

/** Request-local projections. The shared result retains only the measured seconds. */
export interface IPhaseInputs {
  readonly start: number;
  readonly sizes?: Readonly<Partial<Record<IAutoMovieMotionHumanPhasesScaled["by"], number>>>;
  readonly parameters?: Readonly<Record<string, number>>;
  readonly tempo?: number;
  readonly oneFooted?: boolean;
  readonly entered?: {
    readonly family: string;
    readonly events: Readonly<Record<string, number>>;
    readonly hand?: "left" | "right";
    readonly foot?: "left" | "right";
  };
  side?(
    rule: Context.IData<IAutoMovieMotionHumanSideRule>,
  ): "left" | "right" | null;
  cycle?(entity: string, cycle: string): IAutoMovieMotionCycle.IPlanned | null;
  beats?(entity: string, event: string): readonly number[] | null;
  event?(
    key: IAutoMovieMotionPerformance.IActionKey,
    event?: string,
  ): number | null;
  operation?(
    length: Context.IData<IAutoMovieMotionHumanOperationLength>,
  ): number | null;
  quantity?(
    length: Context.IData<IAutoMovieMotionHumanQuantity>,
  ): number | null;
  reaction?(
    length: Context.IData<IAutoMovieMotionHumanPhasesReaction>,
    movement: number,
  ): number | null;
}
