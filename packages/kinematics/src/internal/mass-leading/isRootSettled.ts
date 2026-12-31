import type { IAutoMovieMotionInterval } from "@automovie/interface";
import type { ITimed } from "../leg-solving/ITimed";
import { prepareRootSettlement } from "./prepareRootSettlement";

/**
 * Tell whether goals settle the whole way of a borne root, so that no mass has to find it.
 *
 * The way goes through the poses of these goals. That is so where the root has a stated place at
 * both ends of the time and at each second at which its contacts change, by its start or by a goal that
 * holds it along all three axes. A mass would only lead that place, so its attitude does not matter here.
 *
 * Between two such places the same contacts bear the body, so whether they do is known for each of them by
 * itself. That is judged on the finished movement, and a body that tips over is led by its mass after all. A
 * flight and partners that hold each other need the way of the mass, and behind the last goal nothing is stated.
 *
 * @param interval A time in which nothing else gives the root its place.
 */
export function isRootSettled(
  timed: Pick<ITimed, "staging" | "schedule" | "holders">,
  body: number,
  interval: IAutoMovieMotionInterval,
): boolean {
  return prepareRootSettlement(timed)(body, interval);
}
