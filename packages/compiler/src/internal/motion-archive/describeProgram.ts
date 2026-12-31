import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import { describeLayout } from "./describeLayout";
import { digestText } from "./digestText";
import { needsExactIdentity } from "./needsExactIdentity";

/** The digest that changes when either the form of the bytes or the program changes. */
export function describeProgram(identity: string): string {
  return AutoMovieGeometryPlainContentOperations.digestPlainContent([
    "staged-motion",
    describeLayout(),
    identity,
    // Retire exactly those legacy keys whose header can no longer identify its program.
    ...(needsExactIdentity(identity) ? [digestText(identity)] : []),
  ]);
}
