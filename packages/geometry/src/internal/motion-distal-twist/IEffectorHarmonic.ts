import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";

/** Read a harmonic in a fixed or placed lower-to-effector frame. */
export type IEffectorHarmonic = (placed?: IAutoMovieQuaternion) => IHarmonic;

type IHarmonic = AutoMovieGeometryKinematicsOperations.IHarmonic;
