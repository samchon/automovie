import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import { describeLayout } from "./describeLayout";

/** The digest that changes when either the form of the bytes or the program changes. */
export function describeProgram(identity: string): string {
  return Plain.digestPlainContent([
    "staged-motion",
    describeLayout(),
    identity,
  ]);
}
