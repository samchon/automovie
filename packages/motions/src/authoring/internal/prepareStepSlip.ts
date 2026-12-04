import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionFoothold,
  AutoMovieEnginePhysicalProp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanSegmentClock } from "../../perform/internal/HumanSegmentClock";
import { HUMAN_FOOT_SOCKETS } from "../../internal/foot-support/HUMAN_FOOT_SOCKETS";
import { humanFootHeading } from "../../internal/foot-support/humanFootHeading";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";

/** Carry an already flat-footed stance along the Engine's slip. */
export function prepareStepSlip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.ISlip<Instant>,
  entered: () => IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry } = context;
  const duration: number = props.phases.end;
  const sliding: boolean = props.entry === "sliding";
  const friction: number = AutoMovieMotionHumanRefusal.Bound.least(
    "friction",
    props.friction,
    0,
  );
  if (!(duration > 0 && Number.isFinite(duration)))
    throw clockRefusal("the slip needs a positive finite action window", duration);
  const drift: number = AutoMovieEngineFilmTolerance.REFINEMENT / duration;
  const spin: number = REFINEMENT_RADIANS / duration;
  if (
    entry.base.kind !== "standing" || context.carrier !== undefined ||
    entry.time !== context.offset || (context.beneath?.length ?? 0) !== 0 ||
    (!sliding && AutoMovieEngineVector3.length(entry.velocity.linear) > drift) ||
    AutoMovieEngineVector3.length(entry.velocity.angular) > spin ||
    entry.velocity.spins.some((rate): boolean =>
      rate !== undefined && AutoMovieEngineVector3.length(rate) > spin,
    ) ||
    entry.supports.some(({ part, support }): boolean =>
      support.kind !== "ground" || (part !== "leftFoot" && part !== "rightFoot"),
    )
  )
    throw entryRefusal("the slip needs a standing entry on static ground with matching body rates");

  const plane: IAutoMovieRigidTransform = sliding
    ? continuedPlane(entry, props.plane, duration)
    : props.plane;
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    plane.rotation,
    UP,
  );
  if (!(normal.y > 0)) throw planeRefusal("the plane must face upwards", normal.y);
  const height = (x: number, z: number): number => plane.position.y -
    ((x - plane.position.x) * normal.x + (z - plane.position.z) * normal.z) / normal.y;
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    entry.pose,
  );
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  for (const side of sides) {
    const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    if (sliding && (
      foot.planted || AutoMovieEngineVector3.distance(foot.velocity, entry.velocity.linear) > drift ||
      AutoMovieEngineVector3.length(foot.spin) > spin
    ))
      throw entryRefusal(`the displayed ${side} sole must share the body's translation on the plane`);
    if (!sliding && (!foot.planted || AutoMovieEngineVector3.length(foot.velocity) > drift))
      throw entryRefusal(`the displayed ${side} foot must be planted at rest`);
    const soleNormal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      foot.rotation,
      UP,
    );
    if (AutoMovieEngineVector3.dot(soleNormal, normal) < MINIMUM_NORMAL_COSINE)
      throw entryRefusal(`the displayed ${side} sole must already face the plane`);
    for (const socket of HUMAN_FOOT_SOCKETS) {
      const point: IAutoMovieVector3 = solePoint(side, socket);
      const gap: number = point.y - height(point.x, point.z);
      if (gap < -AutoMovieEngineFilmTolerance.RIGID || gap > AutoMovieEngineFilmTolerance.SITE)
        throw entryRefusal(`the displayed ${side} ${socket} must already touch the plane`);
    }
  }

  const centre: IAutoMovieVector3 = solePoint("left", "sole");
  const inverse = AutoMovieEngineQuaternion.inverse(entry.feet.left.rotation);
  const fit: ReturnType<typeof AutoMovieEngineMotionFoothold.find> =
    AutoMovieEngineMotionFoothold.find({
      near: centre,
      heading: humanFootHeading(entry.feet.left.rotation),
      sole: HUMAN_FOOT_SOCKETS.map((socket): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(solePoint("left", socket), centre),
        ),
      ),
      ground: { height, normal: (): IAutoMovieVector3 => normal },
      friction,
      radius: 0,
    });
  if (!fit.success) throw planeRefusal(fit.fix, fit.value);
  if (!fit.value.slips)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "friction",
      value: friction,
      reason: "the friction coefficient meets or exceeds the grade of the plane",
      fix: "give the slip a grade steeper than this coefficient allows",
    });
  const root: IAutoMovieVector3 = entry.pose.root?.translation ?? entry.posture.root;
  const { position, turn }: ISlideTranslation = prepareTranslation(
    fit.value,
    duration,
    friction,
    root,
    sliding ? entry.velocity.linear : undefined,
  );
  const support: { kind: "ground"; frame: IAutoMovieRigidTransform } = {
    kind: "ground",
    frame: { position: { ...plane.position }, rotation: { ...plane.rotation } },
  };
  return prepareHumanPart({
    tracks: [
      ...entered().tracks.filter((track): boolean => track.type !== "root"),
      {
        type: "root",
        start: 0,
        end: duration,
        position,
        rotation: prepareHumanCurve({
          type: "rotation",
          keys: [{
            type: "stop",
            time: 0,
            value: entry.pose.root?.rotation ?? humanPostureHeading(entry.posture),
          }],
        }),
      },
    ],
    contacts: sides.map((side): IAutoMovieMotionHumanPreparedContact => ({
      kind: "bear", part: `${side}Foot`, support, start: 0, end: 1,
    })),
    events: turn !== undefined
      ? [{ name: "slipTurn", time: turn }]
      : sliding ? [] : [{ name: "slip", time: 0 }],
  });

  function solePoint(
    side: AutoMovieHumanSide,
    point: IAutoMovieMotionHumanFoot.Socket | "sole",
  ): IAutoMovieVector3 {
    const socket: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.sockets[`${point}${side === "left" ? "Left" : "Right"}`];
    const bone = bones[AutoMovieEngineBoneIndex[socket.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, socket.point),
    );
  }
}

/** Reuse the outgoing ground frame after admitting an adjacent two-sole slide. */
function continuedPlane(
  entry: IAutoMovieMotionHumanEntryState,
  requested: IAutoMovieRigidTransform,
  duration: number,
): IAutoMovieRigidTransform {
  const from: IAutoMovieMotionHumanEntryState.IFrom | undefined = entry.from;
  if (from === undefined)
    throw entryRefusal("a sliding entry needs a preceding placed action");
  if (from.offset + from.motion.end !== entry.time ||
    Math.min(from.motion.end, duration) < 2 * HumanSegmentClock.STEP)
    throw clockRefusal("the sliding actions must meet at the preceding action's end with a pose-rate window on each side", duration);

  const left: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find(({ part }): boolean => part === "leftFoot");
  const right: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find(({ part }): boolean => part === "rightFoot");
  if (entry.supports.length !== 2 || left?.kind !== "bear" || right?.kind !== "bear" ||
    left.support.kind !== "ground" || right.support.kind !== "ground" ||
    left.support.frame === undefined || right.support.frame === undefined)
    throw entryRefusal("a sliding entry needs both soles bearing on a fixed inclined plane");

  const plane: IAutoMovieRigidTransform = left.support.frame;
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    plane.rotation,
    UP,
  );
  for (const frame of [right.support.frame, requested]) {
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      UP,
    );
    const separation: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(frame.position, plane.position),
      normal,
    );
    if (AutoMovieEngineVector3.dot(direction, normal) < Math.cos(REFINEMENT_RADIANS) ||
      Math.abs(separation) > AutoMovieEngineFilmTolerance.REFINEMENT)
      throw planeRefusal("a sliding entry needs the same fixed bearing plane", frame);
  }
  return plane;
}

/** Carry the Engine's moving positions and tangents into a world root curve. */
function prepareTranslation(
  foothold: AutoMovieEngineMotionFoothold.IFoothold,
  duration: number,
  friction: number,
  root: IAutoMovieVector3,
  entered: IAutoMovieVector3 | undefined,
): ISlideTranslation {
  if (entered === undefined) {
    const slide: ReturnType<typeof AutoMovieEngineMotionFoothold.prepareSlide> =
      AutoMovieEngineMotionFoothold.prepareSlide({
        foothold,
        duration,
        friction,
        velocity: ZERO,
      });
    if (!slide.success) throw planeRefusal(slide.fix, slide.value);
    return prepareParabolas(
      root,
      duration,
      ZERO,
      AutoMovieEngineVector3.subtract(slide.value(duration), foothold.position),
    );
  }

  const { normal } = foothold;
  const sine: number = Math.hypot(normal.x, normal.z);
  const tangent: IAutoMovieVector3 = { x: 0, y: -sine, z: normal.y };
  const downhill: IAutoMovieVector3 = {
    x: normal.x / sine * normal.y,
    y: tangent.y,
    z: normal.z / sine * normal.y,
  };
  const across: IAutoMovieVector3 = {
    x: normal.z / sine,
    y: 0,
    z: -normal.x / sine,
  };
  const gradeRate: number = AutoMovieEngineVector3.dot(entered, downhill);
  const alongGrade: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    downhill,
    gradeRate,
  );
  const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const acrossRate: number = AutoMovieEngineVector3.distance(entered, alongGrade) * duration <= refinement
    ? 0
    : AutoMovieEngineVector3.dot(entered, across);
  const normalDrift: number = Math.abs(AutoMovieEngineVector3.dot(entered, normal)) * duration;
  if (normalDrift > refinement)
    throw velocityRefusal(entered, `the entry's normal velocity would leave the plane by ${normalDrift.toFixed(3)} m`);
  if (Math.hypot(gradeRate, acrossRate) * duration <= refinement)
    throw velocityRefusal(entered, "the displayed entry needs a resolvable tangential speed");

  function world(x: number, z: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.scale(downhill, z),
      across,
      x,
    );
  }

  // Use a slope frame so a negligible transverse component takes the Engine's
  // exact straight branch regardless of the world's bearing orientation.
  const slide: ReturnType<typeof AutoMovieEnginePhysicalProp.slide> =
    AutoMovieEnginePhysicalProp.slide({
      from: { position: ZERO, rotation: foothold.rotation },
      surface: {
        point: ZERO,
        normal: { x: 0, y: normal.y, z: sine },
        friction,
        resistance: 0,
      },
      velocity: {
        x: acrossRate,
        y: tangent.y * gradeRate,
        z: tangent.z * gradeRate,
      },
      start: 0,
      end: duration,
    });
  if (!slide.success) throw planeRefusal(slide.fix, slide.value);
  const plan: AutoMovieEnginePhysicalProp.ISlidePlan = slide.value;
  if (plan.rest < Infinity)
    throw velocityRefusal(entered, "the Engine's slide comes to permanent rest on this plane");
  if (plan.interval !== undefined)
    return { position: prepareTransverseCurve(plan.interval, root, duration, entered, tangent, world) };
  const delta: IAutoMovieVector3 = displacement(duration);
  return prepareParabolas(
    root,
    duration,
    world(acrossRate, gradeRate),
    delta,
    plan.turn === undefined
      ? undefined
      : {
          time: plan.turn,
          delta: plan.turn === duration ? delta : displacement(plan.turn),
        },
  );

  function displacement(time: number): IAutoMovieVector3 {
    const point: IAutoMovieVector3 = plan.at(time).transform.position;
    return world(point.x, AutoMovieEngineVector3.dot(point, tangent));
  }
}

/** Keep the constant acceleration on each side of a possible uphill turn. */
function prepareParabolas(
  root: IAutoMovieVector3,
  duration: number,
  entryVelocity: IAutoMovieVector3,
  delta: IAutoMovieVector3,
  turn?: ISlideTurn,
): ISlideTranslation {
  const times: number[] = [0];
  const coefficients: number[] = [];
  if (turn === undefined) append(root, duration, entryVelocity, delta);
  else {
    append(root, turn.time, entryVelocity, turn.delta);
    times.push(turn.time);
    if (turn.time < duration)
      append(
        AutoMovieEngineVector3.add(root, turn.delta), duration - turn.time, ZERO,
        AutoMovieEngineVector3.subtract(delta, turn.delta),
      );
  }
  if (turn?.time !== duration) times.push(duration);
  return {
    position: { times, width: 3, degree: 3, coefficients },
    ...(turn === undefined ? {} : { turn: turn.time }),
  };

  function append(
    origin: IAutoMovieVector3,
    span: number,
    rate: IAutoMovieVector3,
    travel: IAutoMovieVector3,
  ): void {
    // For constant acceleration, travel/span is the opening rate plus half
    // the acceleration times the span. The held Engine exit supplies travel.
    const mean: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      travel,
      1 / span,
    );
    for (const axis of ["x", "y", "z"] as const)
      coefficients.push(origin[axis], rate[axis], (mean[axis] - rate[axis]) / span, 0);
  }
}

/** Transfer and certify each native cubic over its whole knot interval. */
function prepareTransverseCurve(
  interval: (t: number) => IAutoMovieMotionTrajectoryInterval,
  root: IAutoMovieVector3,
  duration: number,
  entered: IAutoMovieVector3,
  tangent: IAutoMovieVector3,
  world: (x: number, z: number) => IAutoMovieVector3,
): IAutoMovieMotionHumanPreparedCurve {
  const times: number[] = [0];
  const coefficients: number[] = [];
  const tolerance: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const maximumRateError: number = tolerance / duration;
  for (let time: number = 0; time < duration; ) {
    const { start, end, startState, endState, first, last } = interval(time);
    const h: number = end - start;
    const from: IAutoMovieVector3 = coordinates(startState, 0);
    const to: IAutoMovieVector3 = coordinates(endState, 0);
    const initial: IAutoMovieVector3 = coordinates(first, 0);
    const final: IAutoMovieVector3 = coordinates(last, 0);
    const secant: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(to, from),
      1 / h,
    );

    // The displayed position drops only the native cubic's normal component.
    // Its four Bernstein controls bound the resulting position change.
    const positionError: number = Math.max(
      Math.abs(from.y),
      Math.abs(from.y + h * initial.y / 3),
      Math.abs(to.y - h * final.y / 3),
      Math.abs(to.y),
    );
    // The derivative of the position is quadratic. Elevate it to degree
    // three and subtract it from the independently interpolated velocity's
    // cubic controls. The largest control norm bounds the full rate defect.
    const middle: IAutoMovieVector3 = {
      x: 3 * secant.x - initial.x - final.x,
      y: 0,
      z: 3 * secant.z - initial.z - final.z,
    };
    const rateError: number = Math.max(
      Math.abs(initial.y),
      innerError(initial, coordinates(first, 3), h / 3),
      innerError(final, coordinates(last, 3), -h / 3),
      Math.abs(final.y),
    );
    if (!(positionError <= tolerance && rateError <= maximumRateError))
      throw velocityRefusal(entered,
        `the transverse interval exceeds the film's refinement (${positionError.toExponential(2)} m position error, ${rateError.toExponential(2)} m/s rate error)`);

    const origin: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      world(from.x, from.z),
    );
    const speed: IAutoMovieVector3 = world(initial.x, initial.z);
    const exit: IAutoMovieVector3 = world(final.x, final.z);
    const mean: IAutoMovieVector3 = world(secant.x, secant.z);
    for (const axis of ["x", "y", "z"] as const)
      coefficients.push(
        origin[axis], speed[axis],
        (3 * mean[axis] - 2 * speed[axis] - exit[axis]) / h,
        ((speed[axis] + exit[axis] - 2 * mean[axis]) / h) / h,
      );
    times.push(end);
    time = end;

    function innerError(rate: IAutoMovieVector3, acceleration: IAutoMovieVector3, step: number): number {
      return AutoMovieEngineVector3.distance(
        AutoMovieEngineVector3.addScaled(rate, acceleration, step),
        { x: (rate.x + 2 * middle.x) / 3, y: 0, z: (rate.z + 2 * middle.z) / 3 },
      );
    }
  }
  return { times, width: 3, degree: 3, coefficients };

  function coordinates(values: readonly number[], offset: number): IAutoMovieVector3 {
    const y: number = values[offset + 1]!;
    const z: number = values[offset + 2]!;
    return {
      x: values[offset]!,
      y: tangent.z * y - tangent.y * z,
      z: tangent.y * y + tangent.z * z,
    };
  }
}

/** Prepared rigid translation and optional zero-speed turn on its clock. */
interface ISlideTranslation {
  position: IAutoMovieMotionHumanPreparedCurve;
  turn?: number;
}

/** The elapsed second and displacement at zero uphill speed. */
interface ISlideTurn {
  time: number;
  delta: IAutoMovieVector3;
}

function entryRefusal(reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "slip",
    value: null,
    reason,
    fix: "stage both soles at rest, or continue a shared tangential slide on the same plane",
  });
}

function velocityRefusal(value: IAutoMovieVector3, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "velocity",
    value,
    reason,
    fix: "give both soles the body's tangential velocity on the same plane within the film's refinement",
  });
}

function planeRefusal(reason: string, value: unknown): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "ground",
    value,
    reason,
    fix: "give a single upward plane supporting both soles",
  });
}

function clockRefusal(reason: string, value: number): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "end",
    value,
    reason,
    fix: "give the slip a finite action clock and place a continuation directly after its predecessor",
  });
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const MINIMUM_NORMAL_COSINE: number = Math.cos(
  AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI / 180,
);
const REFINEMENT_RADIANS: number = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180;
