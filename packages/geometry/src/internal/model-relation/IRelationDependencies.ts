import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IStatedPoseCoupling } from "../model-runtime/IStatedPoseCoupling";

/** What `modelState` applies to the coordinates of a model, as the relation checks read it. */
export interface IRelationDependencies {
  /**
   * The law of every coordinate that follows others: those of the record, and behind them
   * the couplings of its stated rig that a pose applies too.
   */
  readonly laws: readonly IJointLaw[];

  /** The followers that a pose puts where their leader takes them, although they may run ahead of it. */
  readonly loose: ReadonlyMap<string, IStatedPoseCoupling>;

  /** The channels without a range that are not read around a circle. */
  readonly unranged: ReadonlySet<string>;

  /** The travel of each axis of a joint, or the only one of a channel. */
  readonly travels: (id: string) => readonly IRelationDependencies.ITravel[];
}

export namespace IRelationDependencies {
  /** The values of one axis at which a relation is read. */
  export interface ITravel {
    /** The admitted values, or null without a bound. */
    readonly range: readonly [number, number] | null;

    /** The value that it takes when a pose leaves it out. */
    readonly rest: number;

    /** Distinct values that are combined with those of the other axes, the rest first. */
    readonly ends: readonly number[];

    /** Both borders of the seven inner places. Equal borders leave none. */
    readonly span: readonly [number, number];
  }
}
