import type { IAutoMovieArchetypeError } from "../errors/IAutoMovieArchetypeError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieAffordance } from "./IAutoMovieAffordance";
import type { IAutoMovieModelPart } from "./IAutoMovieModelPart";

/**
 * A compiled model with its joints at stated values. Its lists are the
 * caller's.
 *
 * @template Id The model's joint and site ids.
 */
export interface IAutoMovieCompiledModelPose<Id extends string = string> {
  /** Every joint's value, degrees or metres, with each follower's. */
  readonly travels: ReadonlyMap<string, number>;

  /** The parts where the joints put them, with every line laid again. */
  readonly parts: IAutoMovieModelPart[];

  /** The joints and sites; one that holds a line is turned along it. */
  readonly affordances: (IAutoMovieAffordance & { id: Id })[];

  /** The colliders of the parts; none for a drawn-only model. */
  shapes(): IAutoMoviePhysicalShape[];

  /**
   * One of the model's lines.
   *
   * @param id The line's id.
   * @returns Where it runs, or the model's lines for an unknown id.
   */
  line(
    id: string,
  ): IAutoMovieResult<
    IAutoMovieCompiledModelPose.ILine,
    IAutoMovieArchetypeError,
    null
  >;
}

/** What a pose gives beside its parts. */
export namespace IAutoMovieCompiledModelPose {
  /** Where a taut line runs. */
  export interface ILine {
    /** Its first end with what it runs on beyond a holding site, metres. */
    from: IAutoMovieVector3;

    /** Its other end, likewise. */
    to: IAutoMovieVector3;

    /** Distance between the two, metres. */
    length: number;

    /**
     * Whether the ends are closer than the line's rest length; false for a line
     * that states none.
     */
    slack: boolean;
  }
}
