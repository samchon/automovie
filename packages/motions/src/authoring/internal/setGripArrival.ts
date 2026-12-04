import {
  AutoMovieEngineBoneIndex,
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
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareClosePreparedLimb } from "../../perform/internal/prepareClosePreparedLimb";
import { prepareLayPreparedLimb } from "../../perform/internal/prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "../../perform/internal/preparePlacePreparedBone";
import { prepareReadPreparedLimb } from "../../perform/internal/prepareReadPreparedLimb";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedScalar } from "../../perform/internal/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";
import { prepareFitHumanLimb } from "../../posture/internal/prepareFitHumanLimb";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../../posture/internal/prepareReadHumanLimbSeed";
import { prepareHumanBeneath } from "./prepareHumanBeneath";
import { refuseMovingGrip } from "./refuseMovingGrip";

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
  const at: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    position,
  );
  const before: IAutoMovieVector3 = at(previous);
  const contact: IAutoMovieVector3 = at(closed);
  const after: IAutoMovieVector3 = at(next);
  for (const axis of ["x", "y", "z"] as const) {
    const incoming: number = (contact[axis] - before[axis]) / (closed - previous);
    const outgoing: number = (after[axis] - contact[axis]) / (next - closed);
    // Fritsch and Carlson (1980, Lemma 2): with the other endpoint at rest,
    // the tangent is between zero and three times the segment's slope.
    const low: number = Math.max(
      Math.min(0, 3 * incoming),
      Math.min(0, 3 * outgoing),
    );
    const high: number = Math.min(
      Math.max(0, 3 * incoming),
      Math.max(0, 3 * outgoing),
    );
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
    context,
    track,
    contact,
    velocity,
    closed,
    step,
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
      {
        ...goal,
        point: AutoMovieEngineVector3.addScaled(point, velocity, delta),
      },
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
    context,
    track,
    under,
    point,
    rotation,
    velocity,
    closed,
    step,
    rates,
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
  const nextParent: IAutoMovieRigidTransform = parentAt(
    under(closed + elapsed),
  );
  const position: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    point,
    velocity,
    elapsed,
  );
  const nextSwivel: number = swivel + elapsed * rates.swivel;
  const nextTwist: number = twist + elapsed * rates.twist;
  function sample(s: number, t: number): IAutoMovieVector3 {
    const q: IAutoMovieQuaternion = read(
      nextParent,
      close(nextParent, { position, rotation, swivel: s, twist: t }),
    ).rotation;
    return AutoMovieEnginePhysicalRotationVector.log(
      AutoMovieEngineQuaternion.multiply(q, inverse),
    );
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
  const enter: boolean = joinsGripAngle(
    angle - before,
    closed - previous,
    velocity,
  );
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
    times: [
      ...curve.times.slice(0, index - 1),
      ...spans.times,
      ...curve.times.slice(index + 2),
    ],
    degree,
    coefficients,
  };
}
