import type { AutoMovieHumanoidBone, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** Shows a performer's reference with what its body was found to change. */
export type IBodyMover = (subject: Reader.ISubject, instant: Reader.IInstant) => IBodyMover.IShown;

/** Companion types of {@link IBodyMover}. */
export namespace IBodyMover {
  export interface IShown {
    readonly subject: Reader.ISubject;
    /** The bearings and pins that the pose misses. A limb with a goal tells its own misses. */
    readonly missed: readonly IMiss[];
  }
  export interface IMiss {
    readonly bone: AutoMovieHumanoidBone;
    readonly metres: number;
    readonly degrees: number;
  }
}
