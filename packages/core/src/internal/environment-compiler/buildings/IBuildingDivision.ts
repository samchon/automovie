import type {
  IAutoMovieAffordance,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieModel,
  IAutoMovieOperationState,
} from "@automovie/interface";

/** A model divided into what some of its joints move and what they leave. */
export interface IBuildingDivision {
  /** What none of them moves. */
  readonly fixed: IAutoMovieModel;

  /** What each one moves, after the one that carries it. */
  readonly members: readonly IBuildingDivision.IMember[];

  /** Least and greatest value of each joint, in degrees or metres. */
  readonly ranges: ReadonlyMap<string, IBuildingDivision.IRange>;

  /**
   * A state of a building's operation.
   *
   * @param id The state's id.
   * @param read The value of a joint that follows none, in its own unit.
   */
  readonly stand: (
    id: string,
    read: (joint: string) => number,
  ) => IAutoMovieOperationState;
}
export namespace IBuildingDivision {
  /** What one joint moves. */
  export interface IMember {
    /** The joint in the whole model's frame. */
    readonly joint: IAutoMovieAffordance;

    /** The joint that carries this one, or `null` for what stays in place. */
    readonly parent: string | null;

    /** Its parts with what they carry to hold or touch, in the whole frame. */
    readonly model: IAutoMovieModel;

    /** The box about its vertices at rest, in the whole frame. */
    readonly bounds: NonNullable<IAutoMovieComputeModelRestExtent.IResult>;
  }

  /** Least and greatest value of a joint. */
  export interface IRange {
    readonly minimum: number;
    readonly maximum: number;
  }
}
