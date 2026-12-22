import type { IAutoMovieMotionHumanSupport, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IClimbMove } from "./IClimbMove";
import type { IGaitContact } from "./IGaitContact";
import type { IGaitEvent } from "./IGaitEvent";
import type { IGaitKnot } from "./IGaitKnot";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitRoot } from "./IGaitRoot";
import { easeKnots } from "./easeKnots";

type Part = IAutoMovieMotionHumanSupport.Part;

/**
 * Lay the moves of a climb one after the other.
 *
 * @param props.held The holds on entry.
 * @param props.seconds The whole time, which the moves share by their own paces;
 *   the sum of those when absent.
 * @returns The plan, with `<limb>Release<n>`, `<limb>Contact<n>` and `move<n>`.
 */
export function assembleClimb(props: {
  root: IGaitRoot;
  held: ReadonlyMap<Part, IAutoMovieRigidTransform | null>;
  moves: readonly IClimbMove[];
  seconds?: number;
}): IGaitPlan {
  const { root, held, moves } = props;
  const paced: number = moves.reduce((sum: number, move: IClimbMove): number => sum + move.seconds, 0);
  const seconds: number = props.seconds ?? paced;
  const contacts: IGaitContact[] = [];
  const events: IGaitEvent[] = [];
  const knots: IGaitKnot[] = [{ second: 0, ...root }];
  const open: Map<Part, IGaitContact> = new Map();
  const counts: Map<string, number> = new Map();
  function hold(effector: Part, start: number, place: IAutoMovieRigidTransform | null): void {
    // A hand or foot turns about the bar as the body passes it.
    const contact: IGaitContact = { effector, start, end: seconds, place, turn: "free" };
    contacts.push(contact);
    open.set(effector, contact);
  }
  function name(event: string, second: number): void {
    const count: number = (counts.get(event) ?? 0) + 1;
    counts.set(event, count);
    events.push({ name: event + count, second });
  }
  for (const [part, place] of held) hold(part, 0, place);
  let passed: number = 0;
  for (const { effector, place, seconds: own, root: next } of moves) {
    const start: number = passed / paced * seconds;
    passed += own;
    const end: number = passed / paced * seconds;
    if (effector) {
      const old: IGaitContact | undefined = open.get(effector);
      if (old) {
        old.end = start;
        open.delete(effector);
        name(effector + "Release", start);
      }
      if (place !== undefined) {
        hold(effector, end, place);
        name(effector + "Contact", end);
        name("move", end);
      }
    }
    knots.push({ second: end, ...next });
  }
  const { position, heading }: IGaitKnot = knots.at(-1)!;
  return { seconds, contacts, guide: easeKnots(knots), end: { position, heading }, events };
}
