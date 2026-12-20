import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieTransform } from "@automovie/interface";

const identity = AutoMovieGeometryTransform.identity;

export const IDENTITY_TRANSFORM: IAutoMovieTransform = identity();
