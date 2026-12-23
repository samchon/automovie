import type { IAutoMovieVehicle } from "../entity/IAutoMovieVehicle";
import type { IAutoMovieArchetypeError } from "../errors/IAutoMovieArchetypeError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieAffordance } from "./IAutoMovieAffordance";
import type { IAutoMovieModelPart } from "./IAutoMovieModelPart";
import type { IAutoMovieModelVehicle } from "./declaration/IAutoMovieModelVehicle";

/**
 * A compiled model with its joints at stated values. Its lists are the
 * caller's.
 *
 * @template Id The model's joint and site ids.
 * @todo Waits for the engine to roll bodies on contacts and to couple their
 *   joints. Then bodies, joints, contacts and couplings replace this type.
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
   * One joint's value.
   *
   * @param id The joint's id, a leader's or a follower's.
   * @returns Its value, degrees or metres, or the model's joints for an unknown
   *   id.
   */
  travel(
    id: string,
  ): IAutoMovieResult<number, IAutoMovieArchetypeError, null>;

  /**
   * One joint or site.
   *
   * @param id Its id.
   * @returns It at this pose, or the model's joints and sites for an unknown
   *   id.
   */
  affordance(
    id: string,
  ): IAutoMovieResult<
    IAutoMovieAffordance & { id: Id },
    IAutoMovieArchetypeError,
    null
  >;

  /**
   * One affordance's frame in the world, with the model placed.
   *
   * @param id Its id.
   * @param placement The model's placement in the world, with unit scale.
   * @returns The frame, or the model's affordances for an unknown id.
   */
  placed(
    id: string,
    placement: IAutoMovieTransform,
  ): IAutoMovieResult<IAutoMovieTransform, IAutoMovieArchetypeError, null>;

  /**
   * The vehicle sheet a family's command reads from this pose.
   *
   * @param command The sheet's values and where each measured one is read.
   * @returns The sheet, or the findings on the joints and sites it names.
   */
  vehicle(
    command: IAutoMovieModelVehicle<Id>,
  ): IAutoMovieResult<
    IAutoMovieVehicle<Id> | IAutoMovieVehicle.ITowed<Id>,
    IAutoMovieArchetypeError,
    null
  >;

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
