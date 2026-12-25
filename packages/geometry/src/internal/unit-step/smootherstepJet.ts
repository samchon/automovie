import * as AutoMovieGeometryUnitStepOperations from "../../operations/AutoMovieGeometryUnitStepOperations";
const smootherstep = AutoMovieGeometryUnitStepOperations.smootherstep;
const smootherstepAcceleration = AutoMovieGeometryUnitStepOperations.smootherstepAcceleration;
const smootherstepRate = AutoMovieGeometryUnitStepOperations.smootherstepRate;

/** The quintic step `smootherstep` and its first two derivatives at `u`. */
export function smootherstepJet(u: number): [number, number, number] {
  return [smootherstep(u), smootherstepRate(u), smootherstepAcceleration(u)];
}
