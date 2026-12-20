import type { AutoMovieGeometryPlanarSupport } from "../../kinematics/inverse/AutoMovieGeometryPlanarSupport";
import type { IPlanarSupportCoordinates } from "./IPlanarSupportCoordinates";

/** Bounds on relative terminal Z, final heading and final joint turn. */
export type PlanarSupportBox = IPlanarSupportCoordinates<AutoMovieGeometryPlanarSupport.IBounds>;
