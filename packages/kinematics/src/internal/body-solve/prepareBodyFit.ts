import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { prepareAdditions } from "../human-layers/prepareAdditions";
import type { IRig } from "../performance/retainedRigs";
import { easedAttitude } from "./easedAttitude";
import { FRAMES } from "./FRAMES";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyDrift } from "./IBodyDrift";
import type { IBodyInstant } from "./IBodyInstant";
import type { IBodyMaterial } from "./IBodyMaterial";
import type { IBodyMoment } from "./IBodyMoment";
import type { IBodyRefusal } from "./IBodyRefusal";
import type { IBodyTerms } from "./IBodyTerms";
import { prepareBody } from "./prepareBody";
import { prepareBodyChange } from "./prepareBodyChange";
import { prepareBodyDemand } from "./prepareBodyDemand";
import { prepareBodyFreedoms } from "./prepareBodyFreedoms";
import { prepareBodyJump } from "./prepareBodyJump";
import { prepareBodyMove } from "./prepareBodyMove";
import { prepareBodyRows } from "./prepareBodyRows";
import { prepareReferenceBreaks } from "./prepareReferenceBreaks";

/** Seconds between two readings of the reference that give its rate. */
const BESIDE: number = 0.001;

/**
 * Prepare one performer's whole body to answer for what its limbs alone cannot,
 * and for what the layers add to it.
 *
 * @param props.read The reference at an instant, null where it has no pose.
 * @param props.loose Whether a limb travels in joint angles at an instant.
 * @param props.terms The terms on which a limb keeps its goal at an instant, null without any.
 * @param props.events The seconds at which something begins or ends.
 * @param props.added What the performer's layers add, null without one.
 * @param props.material The measured body, null for one without a measure.
 * @returns The pose that keeps every limit at an instant, or null when the
 *   reference keeps them all without a layer or the body has no measure. The
 *   refusal says which limits oppose each other where no pose keeps them all.
 */
export function prepareBodyFit(props: {
  readonly rig: IRig;
  readonly contacts: readonly Reader.IContact[];
  readonly interval: IAutoMovieMotionInterval;
  readonly events: readonly number[];
  readonly added: prepareAdditions.IOutput | null;
  material(): IBodyMaterial | null;
  loose(limb: AutoMovieHumanLimb, instant: Reader.IInstant): boolean;
  terms(limb: AutoMovieHumanLimb, instant: Reader.IInstant): IBodyTerms | null;
  read(instant: Reader.IInstant): Reader.ISubject | null;
}): (((subject: Reader.ISubject, instant: Reader.IInstant) => Reader.ISubject) & { readonly refusal: IBodyRefusal | null }) | null {
  const { rig, contacts, interval: { start, end }, added, loose, terms, read } = props;
  const events = new Set([start, end, ...props.events.filter((time) => start < time && time < end)]);
  const times = new Set(events);
  for (let frame: number = Math.ceil(start * FRAMES); frame / FRAMES < end; ++frame) times.add(frame / FRAMES);
  const seen: IBodyInstant[] = [];
  for (const time of [...times].sort((a, b) => a - b)) {
    const event: boolean = events.has(time);
    const sides: readonly Reader.IInstant[] = !event ? [{ filmSecond: time }] : [
      ...(time === start ? [] : [{ filmSecond: time, side: "left" as const }]),
      ...(time === end ? [] : [{ filmSecond: time, side: "right" as const }]),
    ];
    for (const instant of sides) {
      const subject: Reader.ISubject | null = read(instant);
      if (subject?.bones && subject.motion) seen.push({ time, event, left: instant.side === "left", instant, subject });
    }
  }
  const material: IBodyMaterial | null = seen.length ? props.material() : null;
  if (!material) return null;

  const { instants, broken } = prepareReferenceBreaks(seen, read);
  const tools = prepareBody(rig.skeleton!, material.segments);
  const demand = prepareBodyDemand({ rig, body: tools, contacts, soles: material.soles, terminal: end, added });
  const ask = (subject: Reader.ISubject, instant: Reader.IInstant) =>
    demand(subject, instant, (limb) => loose(limb, instant), (limb) => terms(limb, instant));
  const move = prepareBodyMove(rig, tools);
  const jumped = prepareBodyJump(tools.body);
  const pieces: readonly number[] = instants.flatMap(({ time, event }) => event ? [time] : []);
  /** The reference beside an instant, on the side where nothing begins or ends in between. */
  function drift(time: number, left: boolean): IBodyDrift | null {
    const seconds: number = left || pieces.some((event) => time < event && event <= time + BESIDE) ? -BESIDE : BESIDE;
    const subject: Reader.ISubject | null = read({ filmSecond: time + seconds });
    if (!subject?.bones || !subject.motion) return null;
    const { root, joints } = ask(subject, { filmSecond: time + seconds });
    return { root, joints, seconds };
  }
  const asked: readonly IBodyDemand[] = instants.map(({ subject, instant }) => ask(subject, instant));
  const freedoms = prepareBodyFreedoms(asked, (i, limb) => easedAttitude(rig, instants[i]!.subject, limb));
  const rows = (wanted: IBodyDemand, time: number, left: boolean) =>
    prepareBodyRows(tools, wanted, freedoms, wanted.support?.standing ? drift(time, left) : null);
  const moments: IBodyMoment[] = [];
  for (const [i, { time, event, left }] of instants.entries()) {
    const wanted: IBodyDemand = asked[i]!;
    const before: IBodyMoment | undefined = moments[moments.length - 1];
    moments.push({ time, event, left, demand: wanted,
      jump: before?.time === time ? jumped(before.demand, wanted) : null,
      rows: rows(wanted, time, left) });
  }
  const found = prepareBodyChange({
    body: tools.body, stride: tools.stride, freedoms, moments, broken,
    between(time) {
      const subject: Reader.ISubject | null = read({ filmSecond: time });
      if (!subject?.bones || !subject.motion) return null;
      const wanted = ask(subject, { filmSecond: time });
      return { time, event: false, left: false, jump: null, demand: wanted, rows: rows(wanted, time, false) };
    },
  });
  if (!found && !added) return null;
  const change: Float64Array = new Float64Array(tools.body.count);
  const rate: Float64Array = new Float64Array(tools.body.count);
  return Object.assign((subject: Reader.ISubject, instant: Reader.IInstant): Reader.ISubject => {
    if (!subject.bones || !subject.motion) return subject;
    const { filmSecond, side } = instant;
    found?.curve(filmSecond, side === "left" || (side === undefined && filmSecond === end), change, rate);
    return move(subject, ask(subject, instant), freedoms, change, rate);
  }, { refusal: found?.refusal ?? null });
}
