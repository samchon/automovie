import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBaseUnder } from "../../partner-contact/humanBaseUnder";
import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { planHumanAction } from "../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { prepareWardrobeArm } from "./prepareWardrobeArm";
import { prepareWardrobeGrip } from "./prepareWardrobeGrip";
import { prepareWardrobeHandPath } from "./prepareWardrobeHandPath";
import { prepareVerifyWardrobeGrip } from "./prepareVerifyWardrobeGrip";
import { createWardrobeRefusal } from "./createWardrobeRefusal";
import { HUMAN_BONES_ARMS } from "../../body-kinematics/HUMAN_BONES_ARMS";
import { HUMAN_HAND_OWN_BONES } from "../../hand-kinematics/HUMAN_HAND_OWN_BONES";
import { measureHumanThreadOpening } from "../overhead/measureHumanThreadOpening";
import { prepareHumanThreadRoll } from "./prepareHumanThreadRoll";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";

/** Fit the free arm through an independently solved, held material rim. */
export function prepareHumanMaterialThread<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  material: IAutoMovieMotionHumanReach.IThreadMaterial<Instant>,
  { ready, opening, clear, end }: IMaterialTimes,
): IAutoMovieMotionHumanPreparedPart {
  if (props.limb !== "leftArm" && props.limb !== "rightArm")
    throw createWardrobeRefusal(
      "opening",
      props.opening,
      "a material sleeve admits an arm passage",
    );
  const limb: "leftArm" | "rightArm" = props.limb;
  const side: AutoMovieHumanSide = limb === "leftArm" ? "left" : "right";
  const { body, entry, offset }: IAutoMovieMotionHumanActionContext = context;
  if (entry.holds[side] !== undefined)
    throw createWardrobeRefusal(
      "side",
      side,
      "free the arm that threads the material rim",
    );
  if (props.held !== undefined)
    throw createWardrobeRefusal(
      "opening",
      props.opening,
      "keep the material grip in the holder's preceding solve",
    );
  const domain: IAutoMovieMotionHumanProp.ISoftDomain | undefined =
    context.prop(props.garment).prop.soft;
  if (
    domain === undefined ||
    "lattice" in domain ||
    domain.rims?.[props.opening] === undefined
  )
    throw createWardrobeRefusal(
      "opening",
      props.opening,
      "name a rim on the garment's indexed cloth",
    );
  if (offset + ready < 0 || offset + clear > material.end)
    throw createWardrobeRefusal(
      "times",
      clear,
      "place the passage inside the garment's solved span",
    );

  // Whether a bone belongs to the threading arm, shoulder to fingertips.
  function armBone(name: AutoMovieHumanoidBone): boolean {
    return (
      name.startsWith(side) &&
      (name === `${side}Shoulder` ||
        HUMAN_BONES_ARMS.includes(name) ||
        HUMAN_HAND_OWN_BONES.test(name.slice(side.length)))
    );
  }
  if (
    domain.anchors.some(
      ({ binding }): boolean =>
        binding?.kind === "actor-bone" &&
        binding.actor === context.subject &&
        armBone(binding.bone),
    ) ||
    domain.colliders.some(
      (collider): boolean =>
        collider.kind === "body-capsule" &&
        collider.actor === context.subject &&
        (armBone(collider.capsule.from) || armBone(collider.capsule.to)),
    )
  )
    throw createWardrobeRefusal(
      "opening",
      props.opening,
      "solve the opening independently of the threading arm",
    );

  const site: number = AutoMovieEngineFilmTolerance.SITE;
  const radius: number = Math.max(
    body.measure.handBreadth / 2,
    body.measure.forearmRadius,
    body.measure.upperArmRadius,
  ) + site;
  const grip: IAutoMovieVector3 =
    body.surfaces.sockets[side === "left" ? "gripLeft" : "gripRight"].point;
  // The canonical hand's longitudinal axis is X on both sides.
  const gripDepth: number = Math.abs(grip.x);
  const depth: number = Math.max(gripDepth, body.measure.hand - gripDepth) + site;
  const duration: number = clear - ready;
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const crossingShare: number = share((opening - ready) / duration);
  if (crossingShare <= 0 || crossingShare >= 1)
    throw createWardrobeRefusal(
      "times",
      opening,
      "leave an approach and exit around the opening cue",
    );
  const pass: IRimPassage = prepareRimPassage(
    material.read,
    offset,
    domain.solver.fixedStepDuration,
    { ready, opening, clear, end },
    radius,
  );
  // Scale the full stroke so its shorter side still clears the hand.
  const travel: number = depth / Math.min(crossingShare, 1 - crossingShare);
  const axial: number = props.direction === "off" ? -travel : travel;
  // The grip on the rim's guide centre, along the passage axis at a second.
  function position(t: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.addScaled(
      pass.centre(t),
      pass.normal,
      axial * (crossingShare - share((t - ready) / duration)),
    );
  }
  const orient = prepareRotation(side);
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(pass.normal);
  const fingers: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    pass.normal,
    -1,
  );
  const rotations: IAutoMovieQuaternion[] = [
    0, 45, -45, 90, -90, 135, -135, 180,
  ].map((angle: number): IAutoMovieQuaternion =>
    orient({
      fingers,
      palm: AutoMovieEngineQuaternion.rotateVector(turn(angle), pass.edge),
    }),
  );
  const times: readonly number[] = [ready, opening, clear];
  const targets: IAutoMovieVector3[] = times.map(position);
  const rotation: IAutoMovieQuaternion = prepareHumanThreadRoll(context, side)(
    targets,
    rotations,
  );
  const home: IAutoMovieRigidTransform = prepareWardrobeGrip(body, side)(
    entry.posture,
  );
  const approach = prepareWardrobeHandPath(home, {
    position: targets[0]!,
    rotation,
  });
  const path = (t: number): IAutoMovieRigidTransform =>
    t < ready ? approach(t / ready) : { position: position(t), rotation };
  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    end,
    [],
  );
  const place = prepareWardrobeArm(
    body,
    base.posture,
    side,
    path,
    end,
    times,
  );
  const posture = (t: number): IAutoMovieMotionHumanPosture => place(
    base.posture(t),
    t,
  );
  const verify = prepareVerifyWardrobeGrip(context, side, site);
  for (const [index, time] of times.entries())
    verify(posture(time), { position: targets[index]!, rotation });
  const plan: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context,
    side,
    span: { start: 0, ready, relax: end, end },
    rest: prepareHumanArmAnglesAngles(side)(entry.pose),
    plan: {
      ...base,
      posture,
      hands: [side],
      preparePosture: (channels) =>
        channels === undefined || channels.includes(limb)
          ? posture
          : base.posture,
      events: [
        { name: "opening", time: opening },
        { name: "clear", time: clear },
      ],
    },
  });
  return prepareHumanPlan(planHumanAction(plan, context), {
    name: `thread.${limb}`,
    channels: [limb],
    start: 0,
    end,
  });
}

/** Place the centres on the material's own linear sample intervals. */
function prepareRimPassage(
  read: (t: number) => readonly IAutoMovieVector3[],
  offset: number,
  dt: number,
  { ready, opening, clear }: IMaterialTimes,
  radius: number,
): IRimPassage {
  const times: number[] = [ready, opening, clear];
  const after: number = offset + clear;
  for (
    let step: number = Math.floor((offset + ready) / dt) + 1;
    step * dt < after;
    ++step
  ) {
    const time: number = step * dt - offset;
    if (time > ready && time < clear && time !== opening) times.push(time);
  }
  times.sort((a: number, b: number): number => a - b);
  const crossing: readonly IAutoMovieVector3[] = read(offset + opening);
  const placed: IAutoMovieMotionHumanReach.IThreadOpening =
    measureHumanThreadOpening(crossing);
  const { normal } = placed;
  const edge: IAutoMovieVector3 = transverse(
    crossing[1]!,
    crossing[0]!,
    normal,
  );
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const centres: IAutoMovieVector3[] = [];
  let prior: IRimKey | undefined;
  for (const time of times) {
    const rim: readonly IAutoMovieVector3[] =
      time === opening ? crossing : read(offset + time);
    const geometry: IAutoMovieMotionHumanReach.IThreadOpening =
      time === opening ? placed : measureHumanThreadOpening(rim);
    if (
      rim.length !== crossing.length ||
      AutoMovieEngineVector3.dot(geometry.normal, normal) <= 0
    )
      throw createWardrobeRefusal(
        "opening",
        time,
        "keep the same winding and particles throughout the material passage",
      );
    const relative: IAutoMovieVector3[] = rim.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        transverse(point, geometry.centre, normal),
    );
    let margin: number = Infinity;
    let travel: number = 0;
    for (const [i, point] of relative.entries()) {
      const next: IAutoMovieVector3 = relative[(i + 1) % relative.length]!;
      margin = Math.min(
        margin,
        AutoMovieEngineMath.preparePointSegmentDistance(point, next)(origin),
      );
      if (prior !== undefined)
        travel = Math.max(
          travel,
          AutoMovieEngineVector3.distance(point, prior.relative[i]!),
        );
    }
    // Conservative advancement: no point on an interpolated edge can move
    // farther from either observation than its farther vertex (FCL motion bounds).
    const clearance: number =
      Math.min(margin, prior?.margin ?? margin) - travel / 2;
    if (clearance < radius)
      throw createWardrobeRefusal(
        "opening",
        clearance,
        `the material rim needs ${radius} m of radial clearance at film second ${offset + time}`,
      );
    centres.push(geometry.centre);
    prior = { relative, margin };
  }
  const reads: ((t: number) => IAutoMovieVector3)[] = centres.slice(1).map(
    (centre: IAutoMovieVector3, index: number): ((t: number) => IAutoMovieVector3) => {
      const first: number = times[index]!;
      const length: number = times[index + 1]! - first;
      const move = AutoMovieEngineVector3.prepareLerp(centres[index]!, centre);
      return (t: number): IAutoMovieVector3 => move((t - first) / length);
    },
  );
  const segment = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    times.length - 1,
    (index: number): number => times[index + 1]!,
  );
  return {
    normal,
    edge,
    centre: (t: number): IAutoMovieVector3 => {
      if (t <= ready) return centres[0]!;
      if (t >= clear) return centres[centres.length - 1]!;
      return reads[segment(t)]!(t);
    },
  };
}

/** Project a relative position across the sleeve's passage axis. */
function transverse(
  point: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point,
    centre,
  );
  return AutoMovieEngineVector3.addScaled(
    delta,
    normal,
    -AutoMovieEngineVector3.dot(delta, normal),
  );
}

/** The pass and part boundaries in action seconds. */
interface IMaterialTimes {
  /** The hand arrives before the rim. */
  ready: number;

  /** The hand crosses the rim. */
  opening: number;

  /** The hand leaves the rim behind. */
  clear: number;

  /** The action ends. */
  end: number;
}

/** One reference plane and the prepared guide centre over the pass. */
interface IRimPassage {
  /** The rim's normal at the crossing. */
  normal: IAutoMovieVector3;

  /** The rim's first edge, across the normal. */
  edge: IAutoMovieVector3;

  /** The rim's centre at an action second. */
  centre(t: number): IAutoMovieVector3;
}

/** An observation for certifying the next material interval's margin. */
interface IRimKey {
  /** The rim's points about its centre, across the normal. */
  relative: readonly IAutoMovieVector3[];

  /** The least distance from the centre to a rim edge. */
  margin: number;
}
