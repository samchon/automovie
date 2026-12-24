import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IJoiningCore } from "../finger-joining/IJoiningCore";
import type { IJoiningHand } from "../finger-joining/IJoiningHand";
import { prepareJoiningHand } from "../finger-joining/prepareJoiningHand";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import type { IHandJoinings } from "./IHandJoinings";

/**
 * Let the hands of a scene find each other when they join their fingers.
 *
 * A hand is measured once, when a joining first asks for it.
 */
export function prepareHandJoinings(
  rigs: IGoalContext["rigs"],
  actions: readonly IHumanAction[],
): IHandJoinings {
  const hands: Map<string, IAutoMovieResult<IJoiningHand, IAutoMovieCompilerFinding, null>> = new Map();
  const laid: Map<string, { readonly hold: IAutoMovieMotionInterval; readonly cores: readonly IJoiningCore[] }[]> = new Map();
  const name = (performer: string, side: AutoMovieHumanSide): string => JSON.stringify(
    [performer, side],
  );
  return {
    measure(performer, side) {
      const key: string = name(performer, side);
      let hand = hands.get(key);
      if (!hand) {
        const rig = rigs.get(performer);
        hand = rig ? prepareJoiningHand(rig, side) : motionFailure("motion.hand", "reference", performer,
          "a body with a hand", "Nobody by this name has a hand to join.", [performer]);
        hands.set(key, hand);
      }
      return hand;
    },
    stated(performer, side, hold) {
      for (const { row, parts } of actions) if (row.performer === performer) for (
        const part of
        parts
      ) {
        if (
          part.type !== "handClose" || part.props.side !== side || !part.props.fingers
        )
          continue;
        const start = row.instants.find((instant) => instant.name === part.props.start)?.filmSecond;
        const end = row.instants.find((instant) => instant.name === (part.props.end ?? "end"))?.filmSecond;
        if (
          start !== undefined && end !== undefined && shares({ start, end }, hold)
        )
          return part.props.fingers;
      }
      return undefined;
    },
    lying: (performer, side, hold) =>
      laid.get(name(performer, side))?.find((item) => shares(item.hold, hold))?.cores,
    lay(performer, side, hold, cores) {
      const key: string = name(performer, side);
      const list = laid.get(key);
      if (list) list.push({ hold, cores });
      else laid.set(key, [{ hold, cores }]);
    },
  };
}

function shares(
  a: IAutoMovieMotionInterval,
  b: IAutoMovieMotionInterval,
): boolean {
  return a.start < b.end && b.start < a.end;
}
