import type { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

type IHarmonic = AutoMovieGeometryKinematicsOperations.IHarmonic;

/** Read a harmonic in a fixed or placed lower-to-effector frame. */
export type IEffectorHarmonic = (placed?: IAutoMovieQuaternion) => IHarmonic;
