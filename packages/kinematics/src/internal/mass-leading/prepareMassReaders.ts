import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassReader } from "./IMassReader";
import type { IMassState } from "./IMassState";
import { joinActions } from "./joinActions";
import { sweepMassValues } from "./sweepMassValues";

/**
 * Prepare to read any bodies and their common mass from one movement.
 *
 * Every support of a phase, the turning of the limbs and the root below the mass ask at the same
 * bends and halvings, and none of them changes the movement. So the same bodies are read once at each
 * second from each side, for as long as one call works on that movement.
 */
export function prepareMassReaders(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
): (bodies: Iterable<number>) => IMassReader {
  type Answer = ReturnType<IMassReader>;
  const readers: Map<string, IMassReader> = new Map();
  const prepare = (bodies: readonly number[]): IMassReader => {
    const known: Readonly<Record<AutoMovieCompilerSide, Map<number | "-0", Answer>>> = {
      left: new Map(),
      right: new Map(),
    };
    const find = (second: number, side: AutoMovieCompilerSide): Answer => {
      const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
        passes,
        staging,
        pieces,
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
      const actions: IMassState[] = [];
      const masses = sweepMassValues(
        passes,
        staging,
        own,
        "actionInertia",
        (one) => {
          actions.push(one.action!);
          return one.inertia!;
        },
      );
      return masses.success
        ? {
            success: true,
            value: { pose: pose.value, masses: masses.value, mass: joinActions(actions) },
          }
        : masses;
    };
    return (second, side) => {
      const key = Object.is(second, -0) ? "-0" : second;
      const before: Answer | undefined = known[side].get(key);
      if (before) return before;
      const answer: Answer = find(second, side);
      known[side].set(key, answer);
      return answer;
    };
  };
  return (bodies) => {
    const own: readonly number[] = [...new Set(bodies)];
    // The masses are summed in the order of the bodies, so another order is another reading.
    const key: string = own.join();
    const reader: IMassReader = readers.get(key) ?? prepare(own);
    readers.set(key, reader);
    return reader;
  };
}
