import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import type { exerciseClock } from "./exerciseClock";
import type { IExerciseMachine } from "./IExerciseMachine";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Move a machine's joints with the repetitions of a set and keep the hands on its handles.
 *
 * The hands close halfway through `enter`, while the machine still stands. They open halfway
 * through a `release`, once the machine is back where it stood.
 *
 * @param machine The handles and the ways of the joints.
 * @param clock The instants of a set that has an `enter`.
 * @param set Whether the set is left again, and how the elbows bend.
 * @returns The parts and the groups to add to a play whose base is the body's own.
 */
export function machineParts(
  machine: IExerciseMachine, clock: exerciseClock.IClock, set: machineParts.ISet,
): machineParts.IHeld {
  const { on, hands, travels } = machine;
  const { repetitions, held, first, closes } = clock;
  const { leaves, elbow } = set;
  const stop = (time: string, travel: number): IAutoMovieMotionHumanDriveKey<string> => ({ time, travel, stop: true });
  return {
    parts: [
      { type: "inputs", name: "joints", as: "machine" },
      ...(hands === undefined ? [] : [{ type: "inputs" as const, name: "hands", over: ["base", "machine"] }]),
    ],
    groups: {
      // @todo Waits for the engine to solve a prop's joints from the hands or the feet that
      //   hold it. The body's own way then moves the machine and replaces the stated travels.
      joints: travels.map(({ joint, start = 0, effort }) => AutoMovieMotionHumanMechanism.drive<string>({
        prop: on, articulation: joint,
        keys: [
          stop("entering", 0), stop(first, start),
          ...repetitions.flatMap(({ reached, turn, home, next }) => [
            stop(reached, effort), ...(held.effort ? [stop(turn, effort)] : []),
            stop(home, start), ...(held.rest && (next !== closes || leaves) ? [stop(next, start)] : []),
          ]),
          ...(leaves ? [stop("leaving", 0)] : []),
        ],
      })),
      ...(hands === undefined ? {} : {
        hands: SIDES.map((side) => AutoMovieMotionHumanGrip.on<string>({
          side, target: { type: "site", entity: on, site: hands[side] }, time: "entering", take: false,
          ...(elbow === undefined ? {} : { elbow: elbow(side) }),
          ...(leaves ? { release: "leaving", back: "end" } : {}),
        })),
      }),
    },
  };
}

/** Companion types of {@link machineParts}. */
export namespace machineParts {
  /** What a set adds to its machine. */
  export interface ISet {
    /** The set has a `release`. */
    readonly leaves: boolean;

    /** Where each elbow bends; as it was entered when absent. */
    readonly elbow?: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanReach.IElbow;
  }

  /** One group of operations laid over the body. */
  export interface IPart {
    readonly type: "inputs";
    readonly name: string;
    readonly as?: string;
    readonly over?: readonly string[];
  }

  /** The additions to a play. */
  export interface IHeld {
    /** To add to the law's parts. */
    readonly parts: readonly IPart[];

    /** To add to the binding's groups. */
    readonly groups: Readonly<Record<string, readonly IAutoMovieMotionHumanOperand<string>[]>>;
  }
}
