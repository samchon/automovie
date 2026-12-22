import { AutoMovieGeometryExpressionChannelsOperations } from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel,
  IAutoMovieCompilerMotion,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import type { ITake } from "../structures/ITake";
import { TakeFace } from "../TakeFace";

/**
 * Store the face one motion sample shows, by the compiler's own resolution of
 * its preset, channel overrides and visemes.
 *
 * The compiler also returns the preset's own name as a weight, for faces that
 * have such a shape. Only the facial channels are stored.
 *
 * @param expression The compiler's `motion.author.expression`.
 * @param motion The performer's sample, or null for one without a posed body.
 * @returns The channels that leave rest.
 * @throws {Error} When the compiler refuses the expression.
 */
export function readTakeFaceFrame(
  expression: IAutoMovieCompilerMotion["author"]["expression"],
  motion: IAutoMovieMotionSample | null,
): ITake.IFaceFrame {
  const frame: Partial<Record<AutoMovieFacialControlChannel, number>> = {};
  if (motion === null) return frame;
  const resolved: ReturnType<typeof expression> = expression({
    expression: motion.expression,
    ...(motion.visemes === undefined ? {} : { visemes: motion.visemes }),
    ...(motion.voiceEffort === undefined ? {} : { voiceEffort: motion.voiceEffort }),
  });
  if (!resolved.success)
    throw new Error(resolved.errors.map(({ reason }) => reason).join("\n"), { cause: resolved.errors });
  for (const [name, weight] of resolved.value) {
    if (!isChannel(name)) continue;
    const stored: number = Math.round(weight * TakeFace.SCALE);
    if (stored !== 0) frame[name] = stored;
  }
  return frame;
}

function isChannel(name: string): name is AutoMovieFacialControlChannel {
  return Object.hasOwn(AutoMovieGeometryExpressionChannelsOperations.FACIAL_CHANNEL_LAYOUT, name);
}
