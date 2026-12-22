import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { fixedResponsePoint } from "../human-action/fixedResponsePoint";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGaitContact } from "../human-gait/IGaitContact";
import { planRecovery } from "../human-gait/planRecovery";
import { measureStance } from "../human-support/measureStance";
import { motionFailure } from "../motion/motionFailure";
import type { IClockFacts } from "../performance/IClockFacts";
import type { IRig } from "../performance/retainedRigs";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import type { IForceAnswer } from "./IForceAnswer";
import type { IForceClock } from "./IForceClock";
import { planPull } from "./planPull";
import { prepareTopple } from "./prepareTopple";

/** One disturbance: a blow gives a speed at once, a pull an acceleration over a time. */
interface IDisturbance {
  readonly start: number;
  readonly velocity: Vector | null;
  readonly pull: { readonly end: number; readonly acceleration: Vector } | null;
  readonly external?: number;
}

/**
 * Read the disturbance that a body answers and plan the answer on its feet.
 *
 * The disturbance is the declared push or impulse, or the first force of the
 * performance that is open during the response. Physics gives its second and the
 * speed or acceleration of the mass. The plan gives every step time, so the
 * clock and the shown motion have one source.
 *
 * @param props.body The body as it enters the performance, the only pose that the
 *   clock knows.
 * @param props.place The root of another performer when the response begins.
 * @param props.phases The settled phases, absent while the answer decides them.
 */
export function prepareForceClock(props: {
  part: Extract<IHumanAction.Part, { type: "answerForce" }>;
  facts: IClockFacts | undefined;
  actor: string;
  body: { readonly rig: IRig; readonly joints: readonly IAutoMovieJointPose[]; readonly bones?: IAutoMovieResolvedBones } | undefined;
  frame: Frame | undefined;
  start: number;
  place?: (performer: string) => Frame | undefined;
  phases?: IPhasePlan;
}): IAutoMovieResult<IForceClock, Registry.IRelative<string>, null> {
  const { part: { props: declared }, facts, actor, body, frame, start, place, phases } = props;
  const { outcome } = declared;
  const fail = (field: string, reason: string, kind: string = "parameter") => motionFailure("motion.answerForce", kind, actor,
    "a level disturbance of a measured standing body", reason, ["props", field]);
  const mass: number | undefined = facts?.balances?.find((row) => row.actor === actor)?.mass;
  if (!frame || !facts || !body?.bones || mass === undefined)
    return fail("start", "No measured standing entry is available.", "reference");
  if (declared.push && declared.impulse) return fail("push", "Specify either impulse or speed.");
  if (declared.over) return fail("over", "The turn over the fulcrum of a thrower has no law.", "service");
  const onset: number | undefined = phases ? phases.instants.find((a) => a.name === declared.start)?.filmSecond : 0;
  const stop: number | undefined = phases ? phases.instants.find((a) => a.name === declared.end)?.filmSecond : Infinity;
  if (onset === undefined || stop === undefined || onset < 0 || onset >= stop)
    return fail("start", "The response needs two ordered instants.", "timing");

  const measures: ReadonlyMap<keyof IAutoMovieBodyMeasure, number> =
    new Map(facts.measures.filter((row) => row.actor === actor).map((row) => [row.name, row.value]));
  const measure = measureStance({ rig: { ...body.rig, measures }, bones: body.bones, root: frame });
  if (!measure) return fail("start", "Both legs and soles must be measured.", "reference");
  const disturbance = readDisturbance();
  if (!disturbance.success) return disturbance;
  const { start: second, velocity, pull, external } = disturbance.value;
  if (V.length(V.horizontal(velocity ?? pull!.acceleration)) === 0)
    return fail(declared.push ? "push" : "impulse", "The disturbance has no level part.");

  let answer: IForceAnswer | null = null;
  let refusal: IForceClock["refusal"];
  const agreed: number | undefined = phases ? stop : undefined;
  if (velocity) {
    if (outcome === "drawn") return fail("outcome", "A single blow draws nobody along.");
    const planned = planRecovery({ entry: measure.entry, body: measure.body, push: { second, velocity }, tie: "right",
      // A body that resists a blow keeps its feet or steps, as the blow decides.
      ...(outcome !== undefined && outcome !== "resist" && { outcome }), ...(agreed !== undefined && { seconds: agreed }) });
    if (!planned.success) refusal = planned.errors[0]!;
    else if (planned.value.plan) answer = { entry: measure.entry, plan: planned.value.plan, fall: null };
    // The author states the strength of the blow, so that is the value to correct.
    else if (outcome !== "fall") refusal = fail(declared.push ? "push" : "impulse", "The push exceeds the recovery reach.").errors[0]!;
    else answer = blow(velocity);
  } else {
    if (outcome === "absorb" || outcome === "step" || outcome === "fall")
      return fail("outcome", "A steady pull is resisted or it draws the body along.");
    const planned = planPull({ entry: measure.entry, body: measure.body,
      pull: { start: second, ...pull! }, ...(outcome && { outcome }), ...(agreed !== undefined && { seconds: agreed }) });
    if (planned.success) answer = planned.value;
    else refusal = planned.errors[0]!;
  }
  const seconds: number = answer ? answer.plan.seconds + (answer.fall?.topple.seconds ?? 0) : 0;
  if (answer && agreed !== undefined && seconds > agreed) {
    refusal = fail("end", "The answer needs " + (seconds - agreed) + " more seconds.", "timing").errors[0]!;
    answer = null;
  }
  if (refusal && !phases) return { success: false, errors: [refusal], value: null };
  const events: Reader.IAnchor[] = (answer?.plan.events ?? []).map(({ name, second: filmSecond }) => ({ name, filmSecond }));
  return { success: true, value: { seconds: phases?.seconds ?? seconds, events, push: second, answer,
    anchors: Object.fromEntries(events.map(({ name, filmSecond }) => [name, filmSecond])),
    ...(external !== undefined && { external }), ...(refusal && { refusal }) } };

  function readDisturbance(): IAutoMovieResult<IDisturbance, Registry.IRelative<string>, null> {
    const { push, impulse } = declared;
    if (impulse) return { success: true, value: { start: onset!, velocity: V.scale(impulse, 1 / mass!), pull: null } };
    if (push) {
      if (push.speed <= 0) return fail("push", "Speed must be positive.");
      let away: Vector = Q.rotateVector(frame!.rotation, { x: 0, y: 0, z: -1 });
      if (push.from) {
        const { from } = push;
        const source: Vector | undefined = fixedResponsePoint(from) ??
          ((from.type === "site" || from.type === "root") && from.entity && from.entity !== actor
            // Bodies push along the line between them. No pose of the partner exists yet.
            ? place?.(from.entity)?.position : undefined);
        if (!source) return fail("push", "The place that the push comes from is not known.", "reference");
        away = V.horizontal(V.subtract(frame!.position, source));
        if (V.length(away) === 0) return fail("push", "The push comes from the place where the body stands.");
        away = V.normalize(away);
      }
      return { success: true, value: { start: onset!, velocity: V.scale(away, push.speed), pull: null } };
    }
    let first: IDisturbance | undefined;
    for (const [external, load] of (facts!.forces ?? []).entries()) {
      if (load.subject !== actor) continue;
      const open: number = load.kind === "impulse" ? load.time : Math.max(load.start, start + onset!);
      if (open < start + onset! || open >= start + stop! || (load.kind !== "impulse" && load.end <= open) ||
          (first && open - start >= first.start)) continue;
      if (load.kind === "impulse") {
        first = { start: open - start, velocity: V.scale(load.impulse, 1 / mass!), pull: null, external };
        continue;
      }
      if (load.force.type !== "constant") return fail("start", "A force that changes needs its resolved track.", "service");
      first = { start: open - start, velocity: null, external,
        pull: { end: load.end - start, acceleration: V.scale(load.force.value, 1 / mass!) } };
    }
    return first ? { success: true, value: first } : fail("impulse", "No force acts during the response.");
  }
  /** A blow that no step catches: the body stands until it comes and goes over its feet from there. */
  function blow(velocity: Vector): IForceAnswer {
    const { entry, body: { centreHeight } } = measure!;
    const level: Vector = V.horizontal(velocity);
    const rest = { ...entry.root, velocity: { x: 0, y: 0, z: 0 }, turning: 0 };
    const contacts: IGaitContact[] = (["left", "right"] as const).map((side): IGaitContact =>
      ({ effector: `${side}Foot`, start: 0, end: second, place: entry.feet[side], turn: "held" }));
    return { entry, plan: { seconds: second, contacts, guide: () => rest, end: entry.root, events: [] },
      fall: { direction: V.normalize(level),
        topple: prepareTopple({ height: centreHeight, angle: 0, rate: V.length(level) / centreHeight }) } };
  }
}
