import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanSupport as Support,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IStanceClock } from "./IStanceClock";
import { stanceContact } from "./stanceContact";

export function prepareStanceClock(
  part: Extract<IHumanAction.Part, { type: "stanceSupport" }>,
  entry: IStanceClock.Entry | undefined,
  start: number,
  context: Pick<Context, "digest">,
): Result {
  const { props, defaults = [] } = part;
  const fail = (path: Path, reason: string, kind: string = "service"): Result =>
    motionFailure(
      "motion.stanceSupport",
      kind,
      part.type,
      "an ordered sequence of fitted bearings",
      reason,
      ["props", ...path],
    );
  if (!entry?.size)
    return fail(["enter"], "The incoming bearings cannot be determined.");
  if (!props.stances.length)
    return fail(["stances"], "At least one stance is required.", "parameter");
  if (
    props.balance ||
    props.assist ||
    (props.ends?.kind === "seated" &&
    props.ends.seat)
  )
    return fail([props.balance ? "balance" : props.assist ? "assist" : "ends"],
      "The requested balance shift, paired fit or seat binding needs a separate support solve.");
  let clearance: number | undefined;
  for (const [i, use] of defaults.entries()) {
    const { source } = use;
    if (
      source.type === "provisional" ||
      !(source.type === "cited" ? source.citation : source.formula).trim()
    )
      return motionFailure("motion.stanceSupport", "service", use.key, "a sourced default",
        "The stance default lacks evidence.", ["defaults", i]);
    if (use.key !== "step.clearance") continue;
    if (
      use.unit !== "m" ||
      typeof use.value !== "number" ||
      !(use.value > 0 &&
      use.value <= Number.MAX_VALUE)
    )
      return motionFailure("motion.stanceSupport", "range", use.key, "a positive clearance in metres",
        "The step clearance is invalid.", ["defaults", i]);
    if (clearance !== undefined && clearance !== use.value)
      return motionFailure("motion.stanceSupport", "conflict", use.key, "one consistent step clearance",
        "The stance supplies different clearances for the same default.", ["defaults", i]);
    clearance = use.value;
  }
  const route: number = props.enter?.findIndex((r) => r.from.every((p) => entry.has(p))) ??
    -1;
  const prefix = props.enter?.[route]?.stances ?? [];
  const sequence = prefix.length
    ? [...prefix, ...props.stances]
    : props.stances;
  const keys: Base.ISupportKey<string>[] = [];
  const contacts: Contact[] = [];
  const held: Map<Support.Part, Contact> = new Map();
  for (const [name, contact] of entry) {
    const window: Contact = {
      effector: contact.effector,
      target: contact.target,
    };
    contacts.push(window);
    held.set(name, window);
  }
  const anchors: Record<string, number> = Object.create(null);
  anchors.start = 0;
  const events: Reader.IAnchor[] = [];
  const bearings: Map<number, number> = new Map();
  function publish(name: string, filmSecond: number): boolean {
    if (!name.trim() || name === "end" || Object.hasOwn(anchors, name))
      return false;
    anchors[name] = filmSecond;
    events.push({ name, filmSecond });
    return true;
  }
  const before = (a: number, b: number): boolean =>
    a < b &&
      b <= Number.MAX_VALUE &&
      start + a < start + b &&
      start + b <= Number.MAX_VALUE;
  let seconds: number = 0;
  let previous: string = "start";
  for (const [i, stance] of sequence.entries()) {
    const path: Path = i < prefix.length
      ? ["enter", route, "stances", i]
      : ["stances", i - prefix.length];
    const { duration, turn, prefer } = stance;
    if (duration === undefined)
      return fail([...path, "duration"], "No measured movement duration is available.");
    const end: number = seconds + duration;
    if (!before(seconds, end)) return fail([...path, "duration"],
      "The movement must advance both local and film time.", "timing");
    if (
      stance.shape?.length ||
      stance.angles?.length ||
      stance.centre ||
      stance.shoulders !== undefined
    )
      return fail([...path, stance.shape?.length ? "shape" : stance.angles?.length ? "angles" :
        stance.centre ? "centre" : "shoulders"], "A constrained whole-body pose is required.");
    if (turn !== undefined && prefer?.yaw !== undefined && turn !== prefer.yaw)
      return fail([...path, "turn"], "The preferred yaw conflicts with the stance heading.", "conflict");
    if (!stance.contacts.length)
      return fail([...path, "contacts"], "A stance needs a bearing.", "support");
    const next: Map<Support.Part, Contact> = new Map();
    const added: Contact[] = [];
    const steps: Set<Support.Part> = new Set();
    for (const [j, request] of stance.contacts.entries()) {
      const name: Support.Part = request.part;
      const where: Path = [...path, "contacts", j];
      if (next.has(name))
        return fail(where, "Two contacts claim " + name + ".", "duplicate");
      if (request.target === "on" && !props.on)
        return fail([...where, "target"], "The named support surface is missing.", "reference");
      if (
        request.inset !== undefined &&
        (request.target !== "on" ||
        !(Math.abs(request.inset) <=
        Number.MAX_VALUE))
      )
        return fail([...where, "inset"], "An inset needs a finite share on the declared surface.", "range");
      const window: Contact | undefined = stanceContact(request, props.on);
      if (!window)
        return fail(where, "This contact needs a separate target, grip or material fit.");
      const old: Contact | undefined = held.get(name);
      const moves: boolean = !!old && (!!request.step || (!!window.target && (!old.target ||
        (old.target !== window.target &&
          context.digest(old.target) !== context.digest(window.target)))));
      if (moves) {
        if (window.effector.type !== "hand" && window.effector.type !== "foot")
          return fail(where, "Only an articulated hand or foot can step between bearings.");
        const lift: number | undefined = request.lift ?? clearance;
        if (lift === undefined)
          return fail([...where, "lift"], "The stepping limb needs a measured clearance.");
        if (!(lift > 0 && lift <= Number.MAX_VALUE))
          return fail([...where, "lift"], "The swing must clear both endpoints.", "range");
        steps.add(name);
        window.lift = lift;
      } else if (request.step || request.lift !== undefined)
        return fail(where, "A lift needs a step from a preceding contact.", "parameter");
      if (!old || moves) added.push(window);
      next.set(name, old && !moves ? old : window);
    }
    for (const [j, name] of (stance.free ?? []).entries())
      if (!held.has(name) || next.has(name))
        return fail([...path, "free", j], "A free limb must leave its preceding bearing.", "support");
    const dropping: boolean = [...held.keys()].some((name) => !next.has(name));
    if (steps.size === held.size)
      return fail([...path, "contacts"], "Every support would lift at once.", "support");
    const name: string = stance.event ?? `stance${i}`;
    const bear: string = `bear${i}`;
    let placement: number = end;
    if (steps.size) {
      // IStance assigns one third each to rise, landing and settling.
      const third: number = duration / 3;
      const apex: number = seconds + third;
      placement = seconds + 2 * third;
      if ((stance.bear !== undefined && stance.bear !== 2 * third) ||
          !before(seconds, apex) || !before(apex, placement) || !before(placement, end))
        return fail([...path, "bear"], "The step must retain three distinct thirds.", "timing");
      if (!publish(`lift${i}`, apex))
        return fail(path, "Duplicate swing instant.", "duplicate");
    } else if (stance.bear !== undefined) {
      placement = seconds + stance.bear;
      if (!added.length || !before(seconds, placement) ||
          !(before(placement, end) || (!dropping && stance.bear === duration)))
        return fail([...path, "bear"], "The set-down must occur before the old bearings release.", "timing");
    } else if (added.length && dropping)
      return fail([...path, "bear"], "A transfer needs a set-down instant before release.");
    if (added.length) {
      if (!publish(bear, placement))
        return fail(path, "Duplicate bearing instant.", "duplicate");
      bearings.set(i, placement);
    }
    if (!publish(name, end))
      return fail([...path, "event"], "Invalid or duplicate stance instant.", "duplicate");
    for (const [part, contact] of held) {
      if (steps.has(part)) contact.end = previous;
      else if (!next.has(part)) contact.end = added.length ? bear : previous;
    }
    for (const contact of added) {
      contact.start = bear;
      contacts.push(contact);
    }
    const posture: Base.ISupportKey<string>["posture"] = turn === undefined
      ? (prefer ?? "entered")
      : { joints: {}, ...prefer, yaw: turn };
    if (placement < end) keys.push({ time: bear, posture, stop: true });
    keys.push({ time: name, posture, stop: true });
    held.clear();
    for (const [part, contact] of next) held.set(part, contact);
    previous = name;
    seconds = end;
  }
  anchors.end = seconds;
  for (const [index, event] of (props.events ?? []).entries()) {
    const stance = props.stances[event.stance];
    const i: number = prefix.length + event.stance;
    const at: number | undefined = event.at === "bear"
      ? bearings.get(i)
      : anchors[stance?.event ?? `stance${i}`];
    if (!stance || at === undefined)
      return fail(["events", index], "The referenced stance or set-down is missing.", "reference");
    if (!publish(event.name, at))
      return fail(["events", index, "name"], "Invalid or duplicate event.", "duplicate");
  }
  return {
    success: true,
    value: {
      seconds,
      anchors,
      events,
      defaults,
      support: {
        type: "support",
        props: { contacts, keys, minimumJerk: true, ends: props.ends?.kind },
      },
    },
  };
}
type Contact = Base.ISupportContact<string>;
type Path = readonly (string | number)[];

type Result = IAutoMovieResult<IStanceClock, Registry.IRelative<string>, null>;
