import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Read the inverse mass admitted by the body's mobility. */
export function readXpbdBodyInverseMass(
  body: AutoMovieEngineXpbdBody,
): number {
  return body.dynamic && body.bodyMass > 0 ? 1 / body.bodyMass : 0;
}
