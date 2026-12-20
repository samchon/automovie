import type { IBedVerge as internalIBedVerge } from "../internal/graded-ground/IBedVerge";
import type { IGradedGround as internalIGradedGround } from "../internal/graded-ground/IGradedGround";
import type { IGroundBed as internalIGroundBed } from "../internal/graded-ground/IGroundBed";
import type { IGroundSlope as internalIGroundSlope } from "../internal/graded-ground/IGroundSlope";
import { prepareGradedGround as internalPrepareGradedGround } from "../internal/graded-ground/prepareGradedGround";

/** Shared graded ground operations. */
export namespace AutoMovieGeometryGradedGroundOperations {
  export type IBedVerge = internalIBedVerge;
  export type IGradedGround = internalIGradedGround;
  export type IGroundBed = internalIGroundBed;
  export type IGroundSlope = internalIGroundSlope;
  export const prepareGradedGround = internalPrepareGradedGround;
}
