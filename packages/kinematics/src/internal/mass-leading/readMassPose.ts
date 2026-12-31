import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";

/** Locate each requested root before reading either its centre or its moving load. */
export function readMassPose(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
  framePieces: Parameters<typeof readPose>[0]["framePieces"],
  bodies: readonly number[],
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    framePieces,
    bodies,
    second,
    side,
  });
  if (!pose.success) return pose;
  // readPose keeps the requested order and omits bodies without a root.
  const own = pose.value.bodies;
  if (own.length !== bodies.length) {
    const missing = bodies.find((body, index) => own[index]?.body !== body)!;
    return {
      success: false,
      value: null,
      errors: [stagingFinding({
        kind: "missing",
        segments: ["bodies", missing],
        value: second,
        expected: "A root for each body in the common mass",
        reason: `The place of ${staging.bodies[missing]!.id} is unknown on the ${side} at ${second} s.`,
        fix: "Give the body a root or a hold throughout the phase.",
      })],
    };
  }
  return pose;
}
