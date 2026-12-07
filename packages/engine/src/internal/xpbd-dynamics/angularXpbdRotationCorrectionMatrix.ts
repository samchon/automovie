import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

export function angularXpbdRotationCorrectionMatrix(body: AutoMovieEngineXpbdBody | null): number[] {
  if (body === null || !body.dynamic) return [0, 0, 0, 0, 0, 0, 0, 0, 0];
  return [...body.frozen];
}
