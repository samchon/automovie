import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

export function angularXpbdRotationCorrectionMatrix(
  body: AutoMovieCoreXpbdBody | null,
): number[] {
  if (body === null || !body.dynamic) return [0, 0, 0, 0, 0, 0, 0, 0, 0];
  return [...body.frozen];
}
