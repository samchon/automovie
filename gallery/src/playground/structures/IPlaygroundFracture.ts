import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieMotionProp } from "@automovie/motions";

/** An object that drops and breaks where it lands. */
export interface IPlaygroundFracture {
  /** The name of the motion on the timeline. */
  name: "AutoMovieMotionProp.fracture";

  /** The placed object that breaks. */
  subject: string;

  /** How it is let go, and how its pieces part. */
  params: IPlaygroundFracture.IParameters;
}
export namespace IPlaygroundFracture {
  /** The drop and the pieces of a breaking object. */
  export interface IParameters {
    geometry: AutoMovieMotionProp.IFractureGeometry;

    /** The film second at which it is let go. */
    release: number;

    /** The height of the floor, metres. */
    floor: number;

    friction: number;

    /** The slide of each piece over the floor, metres per second, in the order of the sites. */
    velocities: readonly Pick<IAutoMovieVector3, "x" | "z">[];

    /** Fractional variation of the authored slide speeds, keyed by the film seed. */
    variation: number;
  }
}
