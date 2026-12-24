import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalBalance as Balance } from "@automovie/physics";

import type { IHumanAction } from "../human-action/IHumanAction";
import { fixedResponsePoint } from "../human-action/fixedResponsePoint";
import { motionFailure } from "../motion/motionFailure";
import type { IClockFacts } from "../performance/IClockFacts";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import type { IForceClock } from "./IForceClock";

export function prepareForceClock(
  part: Extract<IHumanAction.Part, { type: "answerForce" }>,
  facts: IClockFacts | undefined, actor: string, frame: Frame | undefined, start: number,
  phases?: IPhasePlan,
): IAutoMovieResult<IForceClock, Registry.IRelative<string>, null> {
  const { props } = part;
  const fail = (field: string, reason: string) => motionFailure(
    "motion.answerForce",
    "parameter",
    actor,
    "a recoverable horizontal push over two planted feet",
    reason,
    ["props", field],
  );
  const body = facts?.balances?.find((row) => row.actor === actor);
  if (!frame || !body || !facts)
    return fail("start", "No measured standing entry is available.");
  const source = props.push?.from && fixedResponsePoint(props.push.from);
  if (props.over || props.outcome === "drawn" || (props.push?.from && !source))
    return motionFailure("motion.answerForce", "service", actor, "an independent disturbance",
      "A coupled push requires a resolved partner frame.");
  if (props.push && props.impulse)
    return fail("push", "Specify either impulse or speed.");
  const onset = phases
    ? phases.instants.find((a) => a.name === props.start)?.filmSecond
    : 0;
  const stop = phases
    ? phases.instants.find((a) => a.name === props.end)?.filmSecond
    : Infinity;
  if (onset === undefined || stop === undefined || onset < 0 || onset >= stop)
    return fail("start", "The response needs two ordered instants.");
  let push = onset;
  let external: number | undefined;
  let impulse = props.impulse;
  if (!props.push && !impulse) {
    for (const [index, load] of (facts.forces ?? []).entries()) {
      if (load.subject !== actor || load.kind !== "impulse" || load.time < start + onset ||
          load.time >= start + stop || (external !== undefined &&
            load.time >= start + push)) continue;
      external = index;
      impulse = load.impulse;
      push = load.time - start;
    }
    if (!impulse)
      return fail("impulse", "No impulse acts during the response.");
  }
  const world = Rigid.preparePoint(frame);
  const center = world(body.center);
  const floor = frame.position.y;
  const forward = Q.rotateVector(frame.rotation, { x: 0, y: 0, z: 1 });
  const toward = source
    ? { x: source.x - center.x, y: 0, z: source.z - center.z }
    : forward;
  if (source && V.length(toward) <= 0)
    return fail("push", "The push origin lies on the vertical axis through the centre of mass.");
  const velocity = impulse
    ? { x: impulse.x / body.mass, y: 0, z: impulse.z / body.mass }
    : V.scale(source ? V.normalize(toward) : forward, -props.push!.speed);
  if (props.push && props.push.speed <= 0)
    return fail("push", "Speed must be positive.");
  const dimensions = new Map(
    facts.measures.filter((d) => d.actor === actor).map((d) => [
      d.name,
      d.value,
    ]),
  );
  const heel = dimensions.get("heel")!, toe = dimensions.get("footLength")! -
    heel;
  const half = dimensions.get("footBreadth")! / 2;
  // Sole coordinates run forward, then left. The measured footprint bounds
  // describe the support rectangle in the standing ankle frame.
  const feet = (["left", "right"] as const).map(
    (side): Balance.IPrepareDisturbanceSpanFoot => {
      const ankle = world(body[side]);
      return {
        bone: side === "left" ? "leftFoot" : "rightFoot",
        side,
        frame: {
          origin: { x: ankle.x, z: ankle.z },
          forward: { x: forward.x, z: forward.z },
        },
        polygon: [
          { x: -heel, y: -half },
          { x: toe, y: -half },
          { x: toe, y: half },
          { x: -heel, y: half },
        ],
      };
    },
  );
  // Grieve and Gear (1966), Ergonomics 9:379, as in 2765abcd3784
  // motions/src/internal/defaults/HUMAN_DEFAULT_ENTRIES.ts, step.length.
  const solved = Balance.prepareDisturbanceSpan(
    {
      seconds: push,
      center,
      velocity,
      mass: body.mass,
      gravity: Gravity.STANDARD,
      feet,
      omega: Math.sqrt(Gravity.STANDARD / (center.y - floor)),
      floor,
      authored: {
        position: { x: center.x, z: center.z },
        velocity: { x: 0, z: 0 },
      },
      maximumStep: dimensions.get("stature")! * 0.41,
    },
    { outcome: props.outcome },
  );
  if (!solved.success) return fail("impulse", solved.errors[0]!.reason);
  const span = solved.value;
  const first = span.swings[0];
  const fallen = span.branches.some((b) => b.kind === "fall");
  const events: Reader.IAnchor[] = [];
  const anchors: Record<string, number> = {};
  function event(name: string, filmSecond: number): void {
    anchors[name] = filmSecond;
    events.push({ name, filmSecond });
  }
  let refusal: IForceClock["refusal"];
  if (fallen || props.outcome === "fall" || (props.outcome === "step" &&
    !first) ||
      (props.outcome === "absorb" && first)) {
    const limit = span.maximumSpeed! * (impulse ? body.mass : 1);
    refusal = { ...fail("outcome", fallen ? "The push exceeds the recovery reach."
      : "The requested outcome does not match the capture trajectory.").errors[0]!,
      feasible: { kind: "range", minimum: 0, maximum: limit, unit: impulse ? "N·s" : "m/s" } };
  } else if (
    span.swings.some((s) => s.end > stop) ||
    (!phases &&
    span.end <= push)
  )
    refusal =
      fail("end", "The response must contain a disturbance and every recovery landing.").errors[0]!;
  if (refusal && !phases)
    return { success: false, errors: [refusal], value: null };
  if (first && !refusal) {
    event("tipped", (first.start + first.end) / 2);
    event("caught", first.end);
    for (const [index, swing] of span.swings.entries())
      event("capture" + (index + 1), swing.end);
  }
  return {
    success: true,
    value: {
      seconds: phases?.seconds ?? span.end,
      events,
      anchors,
      push,
      center,
      span,
      external,
      refusal,
    },
  };
}
