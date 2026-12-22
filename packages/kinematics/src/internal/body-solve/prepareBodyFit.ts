import { AutoMovieGeometryJointRomOperations as Rom } from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { limbFindings } from "../human-action/limbFindings";
import type { IRig } from "../performance/retainedRigs";
import type { IBodyMaterial } from "./IBodyMaterial";
import type { IBodyMoment } from "./IBodyMoment";
import { prepareBody } from "./prepareBody";
import { prepareBodyChange } from "./prepareBodyChange";
import { prepareBodyDemand } from "./prepareBodyDemand";
import { prepareBodyMove } from "./prepareBodyMove";
import { prepareBodyRows } from "./prepareBodyRows";

/** The rate at which film shows a pose, frames a second. */
const FRAMES: number = 24;

/**
 * Prepare one performer's whole body to answer for what its limbs alone cannot.
 *
 * @param props.read The reference at an instant, null where it has no pose.
 * @param props.loose Whether a limb travels in joint angles at an instant.
 * @param props.events The seconds at which something begins or ends.
 * @param props.material The measured body, read only when the reference misses a limit.
 * @returns The pose that keeps every limit at an instant, or null when the
 *   reference keeps them all or the body has no measure.
 */
export function prepareBodyFit(props: {
  readonly rig: IRig;
  readonly contacts: readonly Reader.IContact[];
  readonly interval: IAutoMovieMotionInterval;
  readonly events: readonly number[];
  material(): IBodyMaterial | null;
  loose(limb: AutoMovieHumanLimb, instant: Reader.IInstant): boolean;
  read(instant: Reader.IInstant): Reader.ISubject | null;
}): ((subject: Reader.ISubject, instant: Reader.IInstant) => Reader.ISubject) | null {
  const { rig, contacts, interval: { start, end }, loose, read } = props;
  const events = new Set([start, end, ...props.events.filter((time) => start < time && time < end)]);
  const times = new Set(events);
  for (let frame: number = Math.ceil(start * FRAMES); frame / FRAMES < end; ++frame) times.add(frame / FRAMES);
  const seen: { time: number; event: boolean; instant: Reader.IInstant; subject: Reader.ISubject }[] = [];
  for (const time of [...times].sort((a, b) => a - b)) {
    const event: boolean = events.has(time);
    const sides: readonly Reader.IInstant[] = !event ? [{ filmSecond: time }] : [
      ...(time === start ? [] : [{ filmSecond: time, side: "left" as const }]),
      ...(time === end ? [] : [{ filmSecond: time, side: "right" as const }]),
    ];
    for (const instant of sides) {
      const subject: Reader.ISubject | null = read(instant);
      if (subject?.bones && subject.motion) seen.push({ time, event, instant, subject });
    }
  }
  if (!seen.some(({ subject }) => subject.limbs.some((limb) => limbFindings(limb).length))) return null;
  const material: IBodyMaterial | null = props.material();
  if (!material) return null;

  const tools = prepareBody(rig.skeleton!, material.segments);
  const demand = prepareBodyDemand({ rig, body: tools, contacts, soles: material.soles, terminal: end });
  const ask = (subject: Reader.ISubject, instant: Reader.IInstant) =>
    demand(subject, instant, (limb) => loose(limb, instant));
  const move = prepareBodyMove(rig, tools);
  const moments: IBodyMoment[] = seen.map(({ time, event, instant, subject }) => {
    const wanted = ask(subject, instant);
    return { time, event, subject, demand: wanted, rows: prepareBodyRows(tools.body, wanted) };
  });
  const curve = prepareBodyChange({
    body: tools.body, stride: tools.stride, moments,
    miss(moment, change, rate) {
      moment.rows.read(change, 0);
      const { subject, missed } = move(moment.subject, moment.demand, change, rate);
      let most: number = Math.max(moment.rows.excess(), missed);
      for (const { contacts: touched, limits } of subject.limbs) {
        for (const { errorMetres, boundMetres } of touched)
          if (boundMetres !== null && errorMetres > boundMetres) most = Math.max(most, errorMetres / boundMetres);
        for (const { excessDegrees } of limits) most = Math.max(most, excessDegrees / Rom.ROM_TOLERANCE);
      }
      return most;
    },
  });
  const change: Float64Array = new Float64Array(tools.body.count);
  const rate: Float64Array = new Float64Array(tools.body.count);
  return (subject, instant) => {
    if (!subject.bones || !subject.motion) return subject;
    curve(instant.filmSecond, change, rate);
    return move(subject, ask(subject, instant), change, rate).subject;
  };
}
