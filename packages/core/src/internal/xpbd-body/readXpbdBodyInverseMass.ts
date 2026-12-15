import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Read the inverse mass admitted by the body's mobility. */
export function readXpbdBodyInverseMass(
  body: AutoMovieCoreXpbdBody,
): number {
  return body.dynamic && body.bodyMass > 0 ? 1 / body.bodyMass : 0;
}
