import type { IBegunLeg } from "./IBegunLeg";
import type { IFinished } from "./IFinished";
import type { IWorld } from "./IWorld";
import { joinBehind } from "./joinBehind";

/**
 * Put what a leg gives of a movement that lacks some statements behind what was finished of it.
 *
 * Nothing is told of it, because it only answers where a frame would be.
 *
 * @param second The second from which on it was played.
 */
export function joinWorld(
  { timed, movement, loose }: IWorld,
  begun: IBegunLeg | null,
  second: number,
): IFinished {
  return joinBehind(begun, timed, second, {
    movement,
    loose,
    held: [],
    rounds: [],
    assumed: [],
    untested: [],
    told: [],
  });
}
