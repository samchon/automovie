import { freedAt } from "../finding-placing/freedAt";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseMover } from "./ILooseMover";
import type { ILooseRequest } from "./ILooseRequest";
import { moverOfLoose } from "./moverOfLoose";

/**
 * Tell the second from which the things of a request are simulated, or `Infinity` when all of them only follow.
 *
 * Before the first of them needs forces, each follows by its lag alone. From there on all are run together, because
 * they can push each other, and what swings goes on to swing when the statement has ended. A part whose body asks to
 * come to rest first is simulated from its begin, and matter that nothing carries any more from there on.
 *
 * It reads the whole life of the members and never an asked second, so each run of a request finds the same one.
 */
export function simulatedFrom(
  timed: ITimed,
  members: readonly ILooseRequest.IMember[],
): number {
  const { staging, schedule: { seconds } } = timed;
  let first: number = Infinity;
  for (const { part, from } of members) {
    const mover: ILooseMover = moverOfLoose(timed, part);
    if (mover.by !== "simulation") continue;
    const begin: number = seconds[from]!;
    if (mover.from <= begin || staging.bodies[part.body]!.settles === true) {
      first = Math.min(first, begin);
      continue;
    }
    first = Math.min(first, mover.from, Math.max(begin, freedAt(timed, part) ?? Infinity));
  }
  return first;
}
