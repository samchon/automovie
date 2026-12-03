import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineMotionFrame,
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GRIP_CANDIDATES_TURNS } from "../../compose/internal/HUMAN_GRIP_CANDIDATES_TURNS";
import { prepareHumanReachTrajectoryArm } from "../../compose/internal/prepareHumanReachTrajectoryArm";
import { humanReachTrajectoryOwn } from "../../compose/internal/humanReachTrajectoryOwn";
import { prepareHumanCurve } from "../../compose/prepared/prepareHumanCurve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareClosePreparedLimb } from "../../perform/internal/prepareClosePreparedLimb";
import { prepareLayPreparedLimb } from "../../perform/internal/prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "../../perform/internal/preparePlacePreparedBone";
import { prepareReadPreparedLimb } from "../../perform/internal/prepareReadPreparedLimb";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedScalar } from "../../perform/internal/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareAssembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { prepareFitHumanLimb } from "../../posture/internal/prepareFitHumanLimb";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../../posture/internal/prepareReadHumanLimbSeed";
import { prepareHumanBeneath } from "./prepareHumanBeneath";
import { prepareHumanFrame } from "./prepareHumanFrame";

/** Resolve the chosen bar point in affordance-local metres. */
export function alongGrip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  affordance: IAutoMovieAffordance,
  frame: (time: number) => IAutoMovieRigidTransform,
  start: number,
  along: number | "nearest",
): number {
  const length: number | undefined = affordance.length;
  if (length === undefined || !(length > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "along",
      value: along,
      reason: `the affordance ${affordance.id} has no positive bar length`,
      fix: "choose an affordance with a length, or omit along",
    });
  if (along !== "nearest") {
    if (along >= 0 && along <= 1) return (along - 0.5) * length;
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "along",
      value: along,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: "the share along the bar must be between its two ends",
      fix: "give a share from 0 to 1",
    });
  }
  const beneath: IAutoMovieMotionHumanActionContext =
    props.beneath === undefined
      ? context
      : { ...context, beneath: [...(context.beneath ?? []), props.beneath] };
  const shoulder: IAutoMovieVector3 = prepareHumanFrame(beneath, {
    type: "link",
    link: `${props.side}UpperArm`,
  })(prepareHumanBeneath(beneath)).at(start).position;
  const site: IAutoMovieRigidTransform = frame(start);
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    site.rotation,
    { x: 1, y: 0, z: 0 },
  );
  // Godot 7c97c297793ce4711679491d34693a5719a79ebe, core/math/geometry_3d.h,
  // get_closest_point_to_segment, expressed in metres about the bar's centre.
  return Math.max(
    -length / 2,
    Math.min(
      length / 2,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(shoulder, site.position),
        axis,
      ),
    ),
  );
}

/** Bind a translated grasp marker for candidate geometry, keeping the solid fixed. */
export function atGripPoint(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  affordance: IAutoMovieAffordance,
  shift: number,
  aperture?: number,
): IAutoMovieMotionHumanActionContext {
  const original: IAutoMovieMotionHumanProp = reader.prop;
  const bound: IAutoMovieMotionHumanPropReader = {
    ...reader,
    prop: {
      ...original,
      affordances: original.affordances!.map(
        (site: IAutoMovieAffordance): IAutoMovieAffordance =>
          site !== affordance
            ? site
            : {
                ...site,
                ...(aperture === undefined ? {} : { aperture }),
                frame: {
                  ...site.frame,
                  translation: AutoMovieEngineVector3.add(
                    site.frame.translation,
                    AutoMovieEngineQuaternion.rotateVector(
                      site.frame.rotation,
                      { x: shift, y: 0, z: 0 },
                    ),
                  ),
                },
              },
      ),
    },
  };
  return {
    ...context,
    prop: (subject: string): IAutoMovieMotionHumanPropReader =>
      subject === original.subject ? bound : context.prop(subject),
  };
}

/** Move a cylinder's slide origin to the selected point in the hand's frame. */
export function gripSlide(
  freedom: IAutoMovieMotionContactFreedom | undefined,
  shift: number,
  hand: IAutoMovieQuaternion,
  site: IAutoMovieRigidTransform,
): IAutoMovieMotionContactFreedom | undefined {
  if (shift === 0 || freedom?.type !== "cylinder" || freedom.slide === undefined)
    return freedom;
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    site.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hand,
    freedom.axis,
  );
  const travel: number =
    AutoMovieEngineVector3.dot(axis, direction) >= 0 ? shift : -shift;
  return {
    ...freedom,
    slide: {
      back: Math.max(0, freedom.slide.back + travel),
      ahead: Math.max(0, freedom.slide.ahead - travel),
    },
  };
}

/**
 * Fit the palm to a body site at closure. A body site's tangent frame labels
 * the surface but supplies no handle axis. Rank rolls about its normal, with
 * the declared tangent first, and keep the first that seats the palm with a
 * hinged arm. The contact point and opposing normals are common to all rolls.
 */
export function prepareHumanGripBodyGoal<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  time: number,
): IAutoMovieMotionHumanEffectorGoal {
  const { body, entry } = context;
  const side: AutoMovieHumanSide = props.side;
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const on: AutoMovieHumanoidBone | undefined =
    humanReachTrajectoryOwn(context, props.target);
  const base: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "palm" },
    target: props.target,
    align: "contact",
    freedom: props.freedom ?? { type: "fixed" },
  };
  // A partner's position can recruit the base through Reach.arm. A self site
  // rides the body and needs a roll resolved against that body's contact pose.
  if (on === undefined) return base;
  const chain = body.chains[limb]!.chain;
  if (on === chain.upper || on === chain.lower || on === chain.effector)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target",
      value: props.target.site,
      reason: `the ${limb} would have to follow a site on its own moving chain`,
      fix: "use the other hand to grip this site",
    });
  const beneath: IAutoMovieMotionHumanActionContext =
    props.beneath === undefined
      ? context
      : { ...context, beneath: [...(context.beneath ?? []), props.beneath] };
  const posture: IAutoMovieMotionHumanPosture = prepareHumanBeneath(beneath)(time);
  const pose: IAutoMoviePose = beneath.beneath?.length
    ? prepareAssembleHumanPosture(body)(posture).pose
    : entry.pose;
  const wrist: AutoMovieHumanoidBone = `${side}Hand`;
  const readHand = preparePoseBones(body, [wrist]);
  const palm = HumanHand.prepareOffset(body, side, "palm", "relaxed")();
  const fit = prepareFitHumanLimb(body, limb);
  const roll = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const normalLimit: number = Math.cos(
    (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
  );
  for (const turn of BODY_ROLLS) {
    const goal: IAutoMovieMotionHumanEffectorGoal =
      turn === 0
        ? base
        : {
            ...base,
            offset: { position: { x: 0, y: 0, z: 0 }, rotation: roll(turn) },
          };
    const key: IAutoMovieHumanLimbGoal = prepareHumanReachTrajectoryArm(context, {
      side,
      goal,
      shape: "relaxed",
      opening: time,
      contact: time,
      back: 0,
      uses: [],
      variations: [],
      ...(props.elbow === undefined ? {} : { bend: props.elbow }),
    })(posture, time);
    const fitted = fit(pose, { ...key, touch: true }, []);
    if (fitted.seed === null) continue;
    const shown: IAutoMovieResolvedBone = readHand(fitted.pose)[
      AutoMovieEngineBoneIndex[wrist]
    ]!;
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      key.point,
      AutoMovieEngineQuaternion.rotateVector(key.rotation!, palm.point),
    );
    const displayed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shown.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(shown.worldRotation, palm.point),
    );
    if (
      AutoMovieEngineVector3.distance(displayed, contact) <=
        AutoMovieEngineFilmTolerance.SITE &&
      AutoMovieEngineVector3.dot(
        AutoMovieEngineQuaternion.rotateVector(shown.worldRotation, palm.normal),
        AutoMovieEngineQuaternion.rotateVector(key.rotation!, palm.normal),
      ) >= normalLimit
    )
      return goal;
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "target",
    value: props.target.site,
    feasible: null,
    reason: `the ${limb} cannot seat its palm on ${props.target.site} at ${time} s with its wrist and elbow in range`,
    fix: "bring the site into the hand's reach or stage the body to expose the site",
  });
}

/** Rank rolls in the existing round grasp family nearest its declared tangent. */
const BODY_ROLLS: readonly number[] = [...HUMAN_GRIP_CANDIDATES_TURNS.round].sort(
  (a: number, b: number): number => Math.abs(a) - Math.abs(b),
);

/** Read the translating site's incoming velocity before custody changes. */
export function readGripArrival(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  closed: number,
): IAutoMovieVector3 {
  // Preparing the placed action can already see its own grip on the
  // outgoing side. Keep all three frame samples strictly on the incoming
  // side, including after the grip time's conversion to the film clock.
  const margin: number =
    4 * Number.EPSILON * Math.max(1, Math.abs(context.offset + closed));
  const lookBack: number = AutoMovieEngineMotionFrame.STEP + margin;
  const sample = prepareHumanFrame(context, target)().sample(closed - lookBack);
  // Advance the central derivative to closure with its acceleration. This
  // gives the three-point endpoint derivative for a quadratic path.
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    sample.velocity,
    sample.acceleration,
    lookBack,
  );
  if (
    AutoMovieEngineVector3.length(sample.angularVelocity) > 1e-9 ||
    AutoMovieEngineVector3.length(velocity) <= 1e-9
  )
    refuseMovingGrip(closed, "the closing site must translate without turning");
  return velocity;
}

/** Match the translating site's velocity and keep the wrist's closure attitude. */
export function setGripArrival(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedLimb,
  closed: number,
  stop: number,
  velocity: IAutoMovieVector3,
): IAutoMovieMotionHumanPreparedLimb {
  const { position } = track;
  const index: number = position.times.indexOf(closed);
  const previous: number | undefined = position.times[index - 1];
  const next: number | undefined = position.times[index + 1];
  if (previous === undefined || next !== stop || track.input !== undefined)
    return refuseMovingGrip(closed, "the contact needs a fitted world key on each side");
  const at: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(position);
  const before: IAutoMovieVector3 = at(previous);
  const contact: IAutoMovieVector3 = at(closed);
  const after: IAutoMovieVector3 = at(next);
  for (const axis of ["x", "y", "z"] as const) {
    const incoming: number = (contact[axis] - before[axis]) / (closed - previous);
    const outgoing: number = (after[axis] - contact[axis]) / (next - closed);
    // Fritsch and Carlson (1980, Lemma 2): with the other endpoint at rest,
    // the tangent is between zero and three times the segment's slope.
    const low: number = Math.max(Math.min(0, 3 * incoming), Math.min(0, 3 * outgoing));
    const high: number = Math.min(Math.max(0, 3 * incoming), Math.max(0, 3 * outgoing));
    if (velocity[axis] < low || velocity[axis] > high)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `arrive.velocity.${axis}`,
        value: velocity[axis],
        feasible: { kind: "range", minimum: low, maximum: high, unit: "m/s" },
        reason: `the site velocity cannot join the fitted approach and braking key at ${closed} s without reversing direction`,
        fix: "move the approach or braking key, or change the site's speed",
      });
  }
  const spans: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: [
      { type: "stop", time: previous, value: before },
      { type: "velocity", time: closed, value: contact, velocity },
      { type: "stop", time: next, value: after },
    ],
  });
  const step: number = Math.min(
    AutoMovieEngineMotionFrame.STEP,
    (closed - previous) / 2,
    (next - closed) / 2,
  );
  const rates: IGripArrivalRates = gripArrivalRates(
    context, track, contact, velocity, closed, step,
  );
  return {
    ...track,
    position: replaceGripSpans(position, index, spans),
    swivel: gripAngleArrival(track.swivel, index, rates.swivel, step),
    twist: gripAngleArrival(track.twist, index, rates.twist, step),
  };
}

interface IGripArrivalRates {
  swivel: number;
  twist: number;
}

/** Continue the fixed wrist attitude along its velocity at the closing key. */
function gripArrivalRates(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedLimb,
  point: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  closed: number,
  step: number,
): IGripArrivalRates {
  const { body } = context;
  const under: ReturnType<typeof prepareHumanBeneath> =
    prepareHumanBeneath(context);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const joint: AutoMovieHumanoidBone =
    track.limb === "leftArm" ? "leftLowerArm" : "rightLowerArm";
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    joint,
  ]);
  const lay: ReturnType<typeof prepareLayPreparedLimb> =
    prepareLayPreparedLimb(body, track);
  const posture: IAutoMovieMotionHumanPosture = under(closed);
  const shown: IAutoMoviePose = assemble(lay(closed, [], posture)).pose;
  const bend: IAutoMovieVector3 =
    bones(shown)[AutoMovieEngineBoneIndex[joint]]!.worldPosition;
  const rotation: IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation)(closed);
  const fit: ReturnType<typeof prepareFitHumanLimb> =
    prepareFitHumanLimb(body, track.limb);
  const goal: IAutoMovieHumanLimbGoal = { point, rotation, bend, touch: true };
  const closure: IAutoMovieSwivelSeed | null =
    prepareReadHumanLimbSeed(body, track.limb)(shown);
  if (closure === null)
    return refuseMovingGrip(closed, "the wrist has no hinged fit at the moving key");
  function at(delta: number, near: IAutoMovieSwivelSeed): IAutoMovieSwivelSeed {
    context.work?.({
      kind: "fit",
      operation: "fitHumanLimb",
      command: "AutoMovieMotionHumanGrip.on",
    });
    const seed: IAutoMovieSwivelSeed | null = fit(
      assemble(under(closed + delta)).pose,
      { ...goal, point: AutoMovieEngineVector3.addScaled(point, velocity, delta) },
      [],
      undefined,
      { ...near, tolerance: AutoMovieEngineRomTolerance },
    ).seed;
    if (seed === null || seed.unreached)
      return refuseMovingGrip(closed, "the wrist cannot keep its attitude through the moving key");
    return seed;
  }
  const before: IAutoMovieSwivelSeed = at(-step, closure);
  const after: IAutoMovieSwivelSeed = at(step, closure);
  const scale: number = Math.PI / (360 * step);
  // The wrist has no axial twist channel. The elbow swivel and forearm
  // twist continue its fixed world attitude while the wrist translates.
  const rates: IGripArrivalRates = {
    swivel: scale * AutoMovieEngineMath.shortestDegrees(
      after.swivel - before.swivel,
    ),
    twist: scale * AutoMovieEngineMath.shortestDegrees(
      (after.twist ?? 0) - (before.twist ?? 0),
    ),
  };
  return refineGripArrivalRates(
    context, track, under, point, rotation, velocity, closed, step, rates,
  );
}

/** Stages the closed-form display of the wrist on the two sides of its tangent. */
function refineGripArrivalRates(
  context: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedLimb,
  under: ReturnType<typeof prepareHumanBeneath>,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  velocity: IAutoMovieVector3,
  closed: number,
  step: number,
  rates: IGripArrivalRates,
): IGripArrivalRates {
  const { body } = context;
  const limb: AutoMovieHumanLimb = track.limb;
  const parentAt: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(body, body.chains[limb]!.parent!);
  const close: ReturnType<typeof prepareClosePreparedLimb> =
    prepareClosePreparedLimb(body, limb);
  const read: ReturnType<typeof prepareReadPreparedLimb> =
    prepareReadPreparedLimb(body, limb);
  const swivel: number = prepareReadPreparedScalar(track.swivel)(closed);
  const twist: number = prepareReadPreparedScalar(track.twist)(closed);
  const closureParent: IAutoMovieRigidTransform = parentAt(under(closed));
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    read(closureParent, close(closureParent, { position: point, rotation, swivel, twist })).rotation,
  );
  // Linearize the projected pose close to the closure, as EnginePhysics
  // linearizes a projected joint. Use a smaller angular stencil to stay
  // near the active joint limits at the forward probe.
  const elapsed: number = Math.min(step, Math.cbrt(Number.EPSILON));
  const perturb: number = Math.sqrt(Number.EPSILON);
  const nextParent: IAutoMovieRigidTransform = parentAt(under(closed + elapsed));
  const position: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(point, velocity, elapsed);
  const nextSwivel: number = swivel + elapsed * rates.swivel;
  const nextTwist: number = twist + elapsed * rates.twist;
  function sample(s: number, t: number): IAutoMovieVector3 {
    const q: IAutoMovieQuaternion = read(
      nextParent,
      close(nextParent, { position, rotation, swivel: s, twist: t }),
    ).rotation;
    return AutoMovieEnginePhysicalRotationVector.log(AutoMovieEngineQuaternion.multiply(q, inverse));
  }
  const error: IAutoMovieVector3 = sample(nextSwivel, nextTwist);
  const ds: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      sample(nextSwivel + perturb, nextTwist),
      sample(nextSwivel - perturb, nextTwist),
    ),
    1 / (2 * perturb),
  );
  const dt: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      sample(nextSwivel, nextTwist + perturb),
      sample(nextSwivel, nextTwist - perturb),
    ),
    1 / (2 * perturb),
  );
  const ss: number = AutoMovieEngineVector3.dot(ds, ds);
  const st: number = AutoMovieEngineVector3.dot(ds, dt);
  const tt: number = AutoMovieEngineVector3.dot(dt, dt);
  const rhs: [number, number] = [
    -AutoMovieEngineVector3.dot(ds, error),
    -AutoMovieEngineVector3.dot(dt, error),
  ];
  // Project the attitude error onto the two displayed angular derivatives.
  // When only one rotational constraint is active, one channel suffices.
  const correction: readonly [number, number] | null =
    AutoMovieEngineSolidVector.solve2(ss, st, st, tt, rhs);
  if (correction !== null)
    return {
      swivel: rates.swivel + correction[0] / elapsed,
      twist: rates.twist + correction[1] / elapsed,
    };
  if (tt >= ss && tt > 0)
    return { ...rates, twist: rates.twist + rhs[1] / (tt * elapsed) };
  return ss > 0
    ? { ...rates, swivel: rates.swivel + rhs[0] / (ss * elapsed) }
    : rates;
}

/** Add the closure rate and keep each angular segment monotone. */
function gripAngleArrival(
  curve: IAutoMovieMotionHumanPreparedCurve,
  index: number,
  velocity: number,
  step: number,
): IAutoMovieMotionHumanPreparedCurve {
  const at: (t: number) => number = prepareReadPreparedScalar(curve);
  const previous: number = curve.times[index - 1]!;
  const closed: number = curve.times[index]!;
  const next: number = curve.times[index + 1]!;
  const angle: number = at(closed);
  const before: number = at(previous);
  const after: number = at(next);
  const travel: number = velocity * step;
  if (angle - travel === angle || angle + travel === angle) return curve;
  // If an earlier or later key contradicts the local tangent, the approach
  // turns on that side. Keep the fitted tangent over its neighboring pose
  // interval and put the turn on its own stop instead of overshooting a span.
  const enter: boolean = joinsGripAngle(angle - before, closed - previous, velocity);
  const leave: boolean = joinsGripAngle(after - angle, next - closed, velocity);
  const spans: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys: [
      { type: "stop", time: previous, value: before },
      ...(enter ? [] : [{ type: "stop" as const, time: closed - step, value: angle - travel }]),
      { type: "velocity", time: closed, value: angle, velocity },
      ...(leave ? [] : [{ type: "stop" as const, time: closed + step, value: angle + travel }]),
      { type: "stop", time: next, value: after },
    ],
  });
  return replaceGripSpans(curve, index, spans);
}

/** Test the monotone Hermite limit with a stop at the opposite end. */
function joinsGripAngle(travel: number, span: number, rate: number): boolean {
  return Math.sign(travel) === Math.sign(rate) &&
    Math.abs(rate) <= 3 * Math.abs(travel / span);
}

/** Replace a key's incident spans and preserve the rest of its prepared curve. */
function replaceGripSpans(
  curve: IAutoMovieMotionHumanPreparedCurve,
  index: number,
  spans: IAutoMovieMotionHumanPreparedCurve,
): IAutoMovieMotionHumanPreparedCurve {
  const degree: IAutoMovieMotionHumanPreparedCurve["degree"] =
    curve.degree >= spans.degree ? curve.degree : spans.degree;
  const coefficients: number[] = [];
  function append(source: IAutoMovieMotionHumanPreparedCurve, from: number, to: number): void {
    for (let lane: number = from * source.width; lane < to * source.width; ++lane)
      for (let power: number = 0; power <= degree; ++power)
        coefficients.push(
          power <= source.degree ? source.coefficients[lane * (source.degree + 1) + power]! : 0,
        );
  }
  append(curve, 0, index - 1);
  append(spans, 0, spans.times.length - 1);
  append(curve, index + 1, curve.times.length - 1);
  return {
    ...curve,
    times: [...curve.times.slice(0, index - 1), ...spans.times, ...curve.times.slice(index + 2)],
    degree,
    coefficients,
  };
}

/** Refuse a moving arrival whose site or trajectory cannot carry its tangent. */
export function refuseMovingGrip(value: number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "arrive",
    value,
    reason,
    fix: "give a movable prop's translating grip time to brake, or use a still contact",
  });
}
