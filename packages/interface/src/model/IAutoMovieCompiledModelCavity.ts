import type { IAutoMovieArchetypeError } from "../errors/IAutoMovieArchetypeError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";

/** A compiled model's cavity, ready to judge what goes in and out. */
export interface IAutoMovieCompiledModelCavity {
  /**
   * Set a thing inside.
   *
   * @param load The thing and its place.
   * @returns The room it leaves, or a finding on each dimension that stops it.
   *   Only a cavity its closed gate covers limits the height.
   */
  admit(
    load: IAutoMovieCompiledModelCavity.ILoad,
  ): IAutoMovieResult<
    IAutoMovieCompiledModelCavity.IRoom,
    IAutoMovieArchetypeError,
    null
  >;

  /**
   * Take a thing out, or put it in.
   *
   * @param load The thing at the cavity's end of its way.
   * @param way The straight way out, in the cavity's frame, metres.
   * @param state The joints' values meanwhile; at rest when empty.
   * @returns Nothing when the gate leaves the way free, or the finding on it.
   */
  transfer(
    load: IAutoMovieCompiledModelCavity.ILoad,
    way: IAutoMovieVector3,
    state: Readonly<Partial<Record<string, number>>>,
  ): IAutoMovieResult<null, IAutoMovieArchetypeError, null>;
}

export namespace IAutoMovieCompiledModelCavity {
  /** A thing in a cavity. */
  export interface ILoad {
    /** Names it in a finding. */
    id: string;

    /** Its frame in the cavity's. */
    pose: IAutoMovieRigidTransform;

    /** Its solids in its own frame. */
    shapes: readonly IAutoMoviePhysicalShape[];
  }

  /** The room a thing leaves free, metres. */
  export interface IRoom {
    /** Across, at the tighter side. */
    width: number;

    /** Front to back, at the tighter end. */
    depth: number;

    /** Under the cavity's top; negative for a thing that stands out of it. */
    height: number;
  }
}
