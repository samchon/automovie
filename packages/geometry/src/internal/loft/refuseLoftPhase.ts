import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** A phase may wrap any number of turns but must denote a real angle. */
export function refuseLoftPhase(
  phase: number,
): ReturnType<typeof refuseGeometry> {
  return refuseGeometry("surface", "Loft phase must be finite", {
    path: "$input.phase",
    value: phase,
  });
}
