import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ITimed } from "../leg-solving/ITimed";
import { findPieces } from "../pose-joining/findPieces";
import type { IMassReader } from "./IMassReader";
import type { IMassReaders } from "./IMassReaders";
import type { IMassState } from "./IMassState";
import { joinActions } from "./joinActions";
import { readMassPose } from "./readMassPose";
import { sweepMassValues } from "./sweepMassValues";

/**
 * Prepare to read any bodies and their common mass from one movement.
 *
 * Every support of a phase, the turning of the limbs and the root below the mass ask at the same
 * bends and halvings, and none of them changes the movement. So the same bodies are read once at each
 * second from each side, for as long as one call works on that movement. A reading calculates what is asked of it, and a
 * later one adds only what is missing.
 */
export function prepareMassReaders(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
  framePieces = findPieces.reader(pieces),
): IMassReaders {
  const groups: Map<string, IGroupReaders> = new Map();
  const prepare = (bodies: readonly number[]): IGroupReaders => {
    const known: Readonly<Record<AutoMovieCompilerSide, Map<number | "-0", IKnown>>> = {
      left: new Map(),
      right: new Map(),
    };
    const knownAt = (second: number, side: AutoMovieCompilerSide): IKnown => {
      const key = Object.is(second, -0) ? "-0" : second;
      let one: IKnown | undefined = known[side].get(key);
      if (one === undefined)
        known[side].set(key, one = { pose: readMassPose({ passes, staging }, pieces, framePieces, bodies, second, side) });
      return one;
    };
    /** Read a part of the answer once, with what is missing of the other part if both are wanted. */
    const read = (one: IKnown, moves: boolean, turns: boolean): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
      if (!one.pose.success) return one.pose;
      const action: boolean = moves && !one.moved;
      const inertia: boolean = turns && !one.turned;
      if (!action && !inertia) return one.pose;
      const actions: IMassState[] = [];
      const masses: AutoMovieKinematicsTreeSweep.IInertia[] = [];
      const swept = sweepMassValues(
        passes,
        staging,
        one.pose.value.bodies,
        action ? inertia ? "actionInertia" : "action" : "inertia",
        (sweep): void => {
          if (action) actions.push(sweep.action!);
          if (inertia) masses.push(sweep.inertia!);
        },
      );
      if (!swept.success) {
        one.pose = swept;
        return swept;
      }
      if (action) one.moved = { pose: one.pose.value, mass: joinActions(actions) };
      if (inertia) one.turned = { pose: one.pose.value, masses };
      return one.pose;
    };
    return {
      moved: (second, side) => {
        const one: IKnown = knownAt(second, side);
        const found = read(one, true, false);
        return found.success ? { success: true, value: one.moved! } : found;
      },
      turned: (second, side) => {
        const one: IKnown = knownAt(second, side);
        const found = read(one, false, true);
        return found.success ? { success: true, value: one.turned! } : found;
      },
      whole: (second, side) => {
        const one: IKnown = knownAt(second, side);
        const found = read(one, true, true);
        return found.success
          ? { success: true, value: { ...one.moved!, masses: one.turned!.masses } }
          : found;
      },
    };
  };
  const groupOf = (bodies: Iterable<number>): IGroupReaders => {
    const own: readonly number[] = [...new Set(bodies)];
    // The masses are summed in the order of the bodies, so another order is another reading.
    const key: string = own.join();
    let group: IGroupReaders | undefined = groups.get(key);
    if (group === undefined) groups.set(key, group = prepare(own));
    return group;
  };
  return Object.assign(
    (bodies: Iterable<number>): IMassReader => groupOf(bodies).whole,
    {
      moved: (bodies: Iterable<number>): IMassReader<IMassReader.IMoved> => groupOf(bodies).moved,
      turned: (bodies: Iterable<number>): IMassReader<IMassReader.ITurned> => groupOf(bodies).turned,
    },
  );
}

/** What is known of some bodies at one second from one side. A sweep that fails takes the place of the pose. */
interface IKnown {
  pose: IAutoMovieStagingResult<IAutoMovieResolvedPose>;
  moved?: IMassReader.IMoved;
  turned?: IMassReader.ITurned;
}

/** The readers of the same bodies, which share what they know. */
interface IGroupReaders {
  readonly moved: IMassReader<IMassReader.IMoved>;
  readonly turned: IMassReader<IMassReader.ITurned>;
  readonly whole: IMassReader;
}
