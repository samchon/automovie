import { AutoMovieEngineFilmTolerance, AutoMovieEngineMotionSampling, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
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
import { prepareHumanThreadRoll } from "./prepareHumanThreadRoll";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";
import type { IMaterialTimes } from "./prepare-human-material-thread/IMaterialTimes";
import type { IRimPassage } from "./prepare-human-material-thread/IRimPassage";
import { prepareRimPassage } from "./prepare-human-material-thread/prepareRimPassage";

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
