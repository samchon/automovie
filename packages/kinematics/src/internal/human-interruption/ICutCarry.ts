import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** What an interrupted action still adds to the one that entered at its cut. */
export interface ICutCarry {
  /** Degrees of flexion, abduction and twist, by joint. */
  readonly joints: ReadonlyMap<AutoMovieHumanoidBone, readonly number[]>;
  /** The shift of the root in metres and its turn as a rotation vector in radians, null where the root is not carried. */
  readonly root: { readonly place: ICutCarry.IVector; readonly turn: ICutCarry.IVector } | null;
}

/** Companion types of {@link ICutCarry}. */
export namespace ICutCarry {
  /** A vector and how fast it changes. */
  export interface IVector {
    readonly value: IAutoMovieVector3;
    readonly rate: IAutoMovieVector3;
  }

  /** A body as one action alone has it. */
  export interface IPose {
    readonly root: IAutoMovieRigidTransform;
    /** Degrees of flexion, abduction and twist, by joint. */
    readonly joints: ReadonlyMap<AutoMovieHumanoidBone, readonly number[]>;
  }
}
