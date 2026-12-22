import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometrySortedSearchOperations as Sorted,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGaitContact } from "./IGaitContact";
import type { IGaitEvent } from "./IGaitEvent";
import type { IGaitKnot } from "./IGaitKnot";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitRoot } from "./IGaitRoot";
import type { IGaitStance } from "./IGaitStance";
import { measureTransfer } from "./measureTransfer";
import { settleRoot } from "./settleRoot";

type Part = IAutoMovieMotionHumanSupport.Part;
type Path = readonly (string | number)[];

/** One declared stance whose targets are resolved. */
interface ITransferStance
  extends Pick<IAutoMovieMotionHumanSupport.IStance, "duration" | "bear" | "turn" | "free" | "event"> {
  contacts: readonly {
    part: Part;

    /** The target's frame. The pose decides it when absent. */
    place?: IAutoMovieRigidTransform;

    /** Whether a part that bears is set down anew. */
    step?: boolean;
  }[];

  /** Whether the stance states a posture of its own. */
  posed?: boolean;
}

/**
 * Plan a sequence of bearings: when each part leaves, bears and settles.
 *
 * A move without a duration takes the time measured for its body motion and its
 * distances. Every new bearing holds before an old one lets go. A move with both
 * settles for half as long again after the set-down, so the set-down lies at two
 * thirds of it, and a step rises for the first third.
 *
 * @param props.entry The parts that bear on entry, each with its place, or `null`
 *   where it is not known.
 * @param props.rest Every part's place in the body's rest at its station.
 * @param props.stance The rest or the entered stance the root keeps to its soles.
 * @param props.knee The knee's height over the soles. A hand below it bends the
 *   body.
 * @returns The plan, with `lift<i>`, `bear<i>` and `stance<i>` or the stance's own
 *   event. A refusal names a move that has no measured time, or a set-down that is
 *   not inside its move.
 */
export function planTransfers(props: {
  entry: ReadonlyMap<Part, IAutoMovieRigidTransform | null>;
  rest: Readonly<Record<Part, IAutoMovieRigidTransform>>;
  stance: IGaitStance;
  knee: number;
  stances: readonly ITransferStance[];
}): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
  const { entry, rest, stance, knee, stances } = props;
  const floor: number = Math.min(rest.leftFoot.position.y, rest.rightFoot.position.y);
  // Without a target a part comes down to the floor under its rest.
  function reference(part: Part): IAutoMovieVector3 {
    return { ...rest[part].position, y: floor };
  }
  const contacts: IGaitContact[] = [];
  const events: IGaitEvent[] = [];
  const knots: IGaitKnot[] = [{ second: 0, ...stance.root }];
  let held: Map<Part, IGaitContact> = new Map();
  function hold(part: Part, start: number, place: IAutoMovieRigidTransform | null): IGaitContact {
    const contact: IGaitContact = { effector: part, start, end: start, place, turn: "held" };
    contacts.push(contact);
    return contact;
  }
  for (const [part, place] of entry) held.set(part, hold(part, 0, place));
  function low(bearing: ReadonlyMap<Part, IGaitContact>): boolean {
    return (["leftHand", "rightHand"] as const).some((hand: Part): boolean =>
      bearing.has(hand) && (bearing.get(hand)!.place?.position.y ?? floor) - floor < knee);
  }

  let second: number = 0;
  let facing: number = 0;
  for (const [index, { contacts: declared, free = [], duration, bear, turn, event, posed }] of stances.entries()) {
    const path: Path = ["props", "stances", index];
    const next: Map<Part, IGaitContact> = new Map();
    const travels: Map<Part, number> = new Map();
    const added: IGaitContact[] = [];
    let steps: boolean = false;
    for (const { part, place, step = false } of declared) {
      const old: IGaitContact | undefined = held.get(part);
      const aim: IAutoMovieVector3 = place?.position ?? reference(part);
      const from: IAutoMovieVector3 = old?.place?.position ?? rest[part].position;
      if (old && !step && (!place || V.distance(from, aim) === 0)) {
        next.set(part, old);
        continue;
      }
      steps ||= !!old;
      travels.set(part, V.distance(from, aim));
      const contact: IGaitContact = { effector: part, start: second, end: second, place: place ?? null, turn: "held" };
      next.set(part, contact);
      added.push(contact);
    }
    const left: readonly Part[] = [...held.keys()].filter((part: Part): boolean => !next.has(part));
    for (const part of free) travels.set(part, 0);
    const turned: number = (turn ?? facing) - facing;
    const changed: boolean = added.length > 0 || left.length > 0 || turned !== 0;
    const settles: boolean = steps || (added.length > 0 && left.length > 0);

    let seconds: number | null = duration ?? null;
    if (seconds === null) {
      const arrival: number | null = !changed && posed ? null : measureTransfer({
        from: { parts: new Set(held.keys()), low: low(held) }, to: { parts: new Set(next.keys()), low: low(next) },
        travels, turn: turned });
      if (arrival === null) return motionFailure("motion.transfer", "service", event ?? "stance" + index,
        "a declared duration", changed ? "No measured time exists for a body that lies down or gets up."
          : "No measured time exists for a posture that changes no bearing.", [...path, "duration"]);
      const landed: number = !changed ? 0 : Math.max(bear ?? 0, arrival);
      seconds = settles ? landed * 1.5 : landed;
    }
    const landing: number = !added.length ? 0 : bear ?? (settles ? seconds * 2 / 3 : seconds);
    if (bear !== undefined && (!added.length || (settles ? bear >= seconds : bear > seconds)))
      return motionFailure("motion.transfer", "timing", bear, "a set-down inside its move of " + seconds + " seconds",
        added.length ? "The old bearings have " + (seconds - bear) + " seconds left to let go."
          : "No part is set down in this move.", [...path, "bear"]);

    if (steps) events.push({ name: "lift" + index, second: second + landing / 2 });
    if (added.length) events.push({ name: "bear" + index, second: second + landing });
    for (const [part, contact] of held)
      if (next.get(part) !== contact) contact.end = next.has(part) || !added.length ? second : second + landing;
    for (const contact of added) {
      contact.start = second + landing;
      contacts.push(contact);
    }
    held = next;
    second += seconds;
    facing += turned;
    events.push({ name: event ?? "stance" + index, second });
    const heading: number = stance.root.heading + facing;
    const settled: IGaitRoot | null = settleRoot({
      reference: stance, feet: { left: held.get("leftFoot")?.place, right: held.get("rightFoot")?.place }, heading });
    knots.push({ second, ...(settled ?? { position: knots.at(-1)!.position, heading }) });
  }
  for (const contact of held.values()) contact.end = second;

  const times: Float64Array = Float64Array.from(knots, (knot: IGaitKnot): number => knot.second);
  function guide(at: number): IGaitRoot {
    if (at <= 0) return stance.root;
    if (at >= second) return end;
    const k: number = Sorted.locateSpan(times, at);
    const from: IGaitKnot = knots[k]!, to: IGaitKnot = knots[k + 1]!;
    const share: number = Ease.smootherstep(Math3.clamp((at - from.second) / (to.second - from.second), 0, 1));
    return { position: V.prepareLerp(from.position, to.position)(share),
      heading: from.heading + (to.heading - from.heading) * share };
  }
  const { position, heading }: IGaitKnot = knots.at(-1)!;
  const end: IGaitRoot = { position, heading };
  contacts.sort((a: IGaitContact, b: IGaitContact): number => a.start - b.start || a.end - b.end);
  return { success: true, value: { seconds: second, contacts, guide, end, events } };
}
