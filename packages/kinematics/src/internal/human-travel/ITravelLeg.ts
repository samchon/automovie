import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

export interface ITravelLeg {
  readonly ankle: IAutoMovieVector3;
  readonly pole: IAutoMovieVector3;
  readonly vertical: number;
  readonly minimum: number;
  readonly fore: number;
  readonly dropLimit: number;
  readonly slopeLimit: number;
  depth(fore: number): number;
  /** Toe-down angle needed to keep an unloaded ankle inside its range. */
  pitch(fore: number, vertical: number): number;
}

export namespace ITravelLeg {
  /** What the measure of a leg reads of its steps. */
  export interface IClock {
    readonly entry: IAutoMovieRigidTransform;

    /** Metres that the body goes in one step. */
    readonly advance: number;

    /** Direction in the chest frame for a leading step and closing step. */
    readonly together?: { readonly x: number; readonly z: number };
  }
}
