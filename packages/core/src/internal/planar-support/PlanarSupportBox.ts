import type { AutoMovieCorePlanarSupport } from "../../kinematics/inverse/AutoMovieCorePlanarSupport";
import type { IPlanarSupportCoordinates } from "./IPlanarSupportCoordinates";

/** Bounds on relative terminal Z, final heading and final joint turn. */
export type PlanarSupportBox = IPlanarSupportCoordinates<AutoMovieCorePlanarSupport.IBounds>;
