import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareMixHumanPosture } from "../../posture/internal/mixHumanPosture";
import { prepareCrabWalkClock } from "./crabWalkClock";
import { prepareCrabWalkBoundsHeight } from "./crabWalkBounds";
import { crabWalkBoundsArch } from "./crabWalkBounds";
import { prepareCrabWalkClockStep } from "./crabWalkClock";
import { crabWalkClockContacts } from "./crabWalkClock";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import type { ICrabWalkClockClock } from "./crabWalkClock";
import type { IHumanPlan } from "../prepared/IHumanPlan";

/*
 * A supine quadrupedal crawl, the crab walk (`IAutoMovieMotionHumanCrabWalk`).
 * The body settles from where it is onto its hands, planted behind the
 * shoulders, and its feet, planted ahead of the hips, with the pelvis lifted to
 * the authored height, then travels in the diagonal sequence of a quadrupedal
 * walk: the right hand and the left foot swing together while the other pair
 * bears, then the other pair. The travel follows one minimum-jerk progress, so
 * the crawl leaves and arrives at rest; each swinging end lifts on a half sine
 * over its swing. The hands and the feet are the only contacts. A full backbend
 * arches the spine and hangs the head back, and is refused for a body whose
 * spine and chest cannot extend as far.
 *
 * Sources: the diagonal sequence of quadrupedal walking (Hildebrand,
 * Symmetrical gaits of horses, Science 150, 1965) carried to a supine crawl;
 * the trunk and stance values are authored.
 */

/*
 * How far above the floor a planted palm's surface lies, metres: the floor
 * contact's skin.
 */
export const HUMAN_CRAB_WALK_SKIN: number = 0.005;

/*
 * The trunk and the head over the supports, plain and in a full backbend.
 */
export const HUMAN_CRAB_WALK_SHAPES: Readonly<Record<Variant, IShape>> = {
  plain: { pitch: -70, arch: 0, neck: 25 },
  backbend: { pitch: -95, arch: 70, neck: -45 },
};

/*
 * The world's down.
 */
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/*
 * One limb of the crawl: its contact part, its diagonal group and where it
 * stands from the pelvis.
 */
interface ILimb {
  /*
   * The contact part at its end.
   */
  part: IAutoMovieMotionHumanContactWindow["part"];

  /*
   * Its phase in the stride cycle: 0 for the right hand and the left foot, one
   * half for the other pair.
   */
  phase: number;

  /*
   * Its end's stance from the pelvis in the crawl's frame (`+z` the travel),
   * metres.
   */
  stance: IAutoMovieVector3;

  /*
   * Its middle joint's hint from the end, in the same frame, metres.
   */
  bend: IAutoMovieVector3;
}

/*
 * The crawl's two trunk variants.
 */
type Variant = "plain" | "backbend";

/*
 * One way of holding the trunk over the four supports.
 */
interface IShape {
  /*
   * The whole body's pitch, degrees: negative tips it onto its back.
   */
  pitch: number;

  /*
   * The trunk's whole extension, degrees, shared among its bones by their room.
   */
  arch: number;

  /*
   * The neck's flexion, degrees: positive looks toward the feet, negative hangs
   * the head back.
   */
  neck: number;
}

/*
 * Plan a crab walk.
 * Parameter context: The action's context.
 * Returns: The plan.
 * On `height` outside what the limbs can hold, on `to`
 * for a non-finite travel, and on `backbend` for a spine that cannot arch
 * that far.
 */
export function planHumanCrabWalk<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  params: IAutoMovieMotionHumanBase.ICrabWalk<Instant>,
): IHumanPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const start: number = params.phases.time(params.start);
  const settled: number = params.phases.time(params.settled);
  const arrived: number = params.phases.time(params.arrived);
  if (!(start < settled && settled < arrived))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "arrived",
      value: params.arrived,
      reason: "the settle and travel need two successive nonempty windows",
      fix: "name distinct opening, settled and arrival instants in order",
    });
  const stature: number = body.measure.stature;
  const height: number = prepareCrabWalkBoundsHeight(body.measure)(
    params.height ?? 0.22,
  );
  const to: IAutoMovieVector3 = params.to;
  const shape: IShape =
    params.backbend === true
      ? HUMAN_CRAB_WALK_SHAPES.backbend
      : HUMAN_CRAB_WALK_SHAPES.plain;
  const arched: IAutoMovieMotionHumanPosture["joints"] = crabWalkBoundsArch(
    body,
    shape.arch,
  );

  // The travel in the world, and the heading the body takes: the feet lead
  // along it, or the head does.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const aboutUp: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const turn: IAutoMovieQuaternion = aboutUp(entry.yaw);
  const travel: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    turn,
    {
      x: to.x,
      y: 0,
      z: to.z,
    },
  );
  const distance: number = Math.hypot(to.x, to.z);
  const along: IAutoMovieVector3 =
    distance > 1e-9
      ? AutoMovieEngineVector3.scale(travel, 1 / distance)
      : AutoMovieEngineQuaternion.rotateVector(turn, { x: 0, y: 0, z: 1 });
  const ahead: IAutoMovieVector3 =
    params.lead === "head" ? AutoMovieEngineVector3.scale(along, -1) : along;
  const yaw: number = (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI;
  const facing: IAutoMovieQuaternion = aboutUp(yaw);
  function frame(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(facing, local);
  }

  // The root, at the feet's level, placed so the pitched body's hips sit
  // at the authored height over the pelvis's place.
  const radians: number = (shape.pitch * Math.PI) / 180;
  const hip: number = body.measure.hipHeight;
  const pelvis: IAutoMovieVector3 = {
    x: entry.root.x,
    y: height,
    z: entry.root.z,
  };
  const rootHeight: number = height - hip * Math.cos(radians);
  const rootOffset: IAutoMovieVector3 = frame({
    x: 0,
    y: 0,
    z: -hip * Math.sin(radians),
  });

  // The four ends' stances: the feet ahead of the hips, the hands behind
  // the shoulders, each a little wider than its girdle.
  const ankle: number =
    body.rest[AutoMovieEngineBoneIndex.leftFoot]?.y ?? 0.08 * (stature / 1.75);
  const palm: number = HUMAN_CRAB_WALK_SKIN;
  const trunk: number =
    (body.rest[AutoMovieEngineBoneIndex.leftUpperArm]?.y ??
      hip + 0.3 * stature) -
    (body.rest[AutoMovieEngineBoneIndex.hips]?.y ?? hip);
  // The hands sit well behind the shoulders, so the forearms incline and
  // the wrists extend within their range to lay the palms flat.
  const shoulderBack: number = trunk * Math.sin(-radians) + 0.15 * stature;
  const feetAhead: number = 0.32 * stature;
  const rightHandLimb: ILimb = {
    part: "rightHand",
    phase: 0,
    stance: {
      x: -1.2 * body.measure.shoulderHalfWidth,
      y: palm,
      z: -shoulderBack,
    },
    bend: { x: -0.1, y: 0.25, z: -0.15 },
  };
  const leftFootLimb: ILimb = {
    part: "leftFoot",
    phase: 0,
    stance: { x: 1.3 * body.measure.hipHalfWidth, y: ankle, z: feetAhead },
    bend: { x: 0.05, y: 0.5, z: -0.1 },
  };
  const leftHandLimb: ILimb = {
    part: "leftHand",
    phase: 0.5,
    stance: {
      x: 1.2 * body.measure.shoulderHalfWidth,
      y: palm,
      z: -shoulderBack,
    },
    bend: { x: 0.1, y: 0.25, z: -0.15 },
  };
  const rightFootLimb: ILimb = {
    part: "rightFoot",
    phase: 0.5,
    stance: { x: -1.3 * body.measure.hipHalfWidth, y: ankle, z: feetAhead },
    bend: { x: -0.05, y: 0.5, z: -0.1 },
  };

  // The strides and the clock.
  const clock: ICrabWalkClockClock = prepareCrabWalkClock(distance, stature, {
    settled,
    arrived,
    end: params.phases.end,
    ratio: params.phases.ratio(params.settled, params.arrived),
  });
  const cycles: number = clock.cycles;
  const stride: number = clock.stride;
  const end: number = clock.end;
  const floor: IAutoMovieVector3 = { x: pelvis.x, y: 0, z: pelvis.z };
  // One limb's goal at the time and the travel's progress, cycles.
  function prepareLimb(
    limb: ILimb,
  ): (t: number, progress: number) => IAutoMovieHumanLimbGoal {
    const step: ReturnType<typeof prepareCrabWalkClockStep> =
      prepareCrabWalkClockStep(clock, limb.phase);
    const stance: IAutoMovieVector3 = frame(limb.stance);
    const bend: IAutoMovieVector3 = frame(limb.bend);
    const hand =
      limb.part === "leftHand"
        ? "left"
        : limb.part === "rightHand"
          ? "right"
          : undefined;
    const wrist: IAutoMovieMotionHumanHand.IWrist | undefined =
      hand === undefined
        ? undefined
        : HumanHand.preparePlace(
            body,
            hand,
            "palm",
            "flat",
          )(
            { x: 0, y: 0, z: 0 },
            HumanHand.prepareRotation(hand)({ fingers: ahead, palm: DOWN }),
          );
    const rotation: IAutoMovieQuaternion = wrist?.rotation ?? facing;
    return (t: number, progress: number): IAutoMovieHumanLimbGoal => {
      const [walked, lift] = step(progress);
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          floor,
          AutoMovieEngineVector3.scale(along, walked * stride),
        ),
        AutoMovieEngineVector3.add(stance, { x: 0, y: lift, z: 0 }),
      );
      const endpoint: IAutoMovieVector3 =
        wrist === undefined
          ? point
          : AutoMovieEngineVector3.add(point, wrist.point);
      return {
        point: endpoint,
        rotation,
        bend: AutoMovieEngineVector3.add(endpoint, bend),
        // An end bears only once the body has settled onto its supports.
        planted: lift === 0 && t >= settled,
      };
    };
  }
  const rightArm: ReturnType<typeof prepareLimb> = prepareLimb(rightHandLimb);
  const leftLeg: ReturnType<typeof prepareLimb> = prepareLimb(leftFootLimb);
  const leftArm: ReturnType<typeof prepareLimb> = prepareLimb(leftHandLimb);
  const rightLeg: ReturnType<typeof prepareLimb> = prepareLimb(rightFootLimb);
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...HumanHandShape("left", "flat"),
    ...HumanHandShape("right", "flat"),
    ...arched,
    neck: [shape.neck, 0, 0],
  };
  function crawl(t: number): IAutoMovieMotionHumanPosture {
    const progress: number = clock.progress(t);
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pelvis,
      AutoMovieEngineVector3.scale(along, (progress / cycles) * distance),
    );
    return {
      root: AutoMovieEngineVector3.add(
        { x: centre.x, y: rootHeight, z: centre.z },
        rootOffset,
      ),
      yaw,
      pitch: shape.pitch,
      roll: 0,
      joints: { ...joints },
      limbs: {
        rightArm: rightArm(t, progress),
        leftLeg: leftLeg(t, progress),
        leftArm: leftArm(t, progress),
        rightLeg: rightLeg(t, progress),
      },
    };
  }

  // The contacts: each end bears between its swings.
  const contacts: IAutoMovieMotionHumanContactWindow[] = crabWalkClockContacts(
    clock,
    [rightHandLimb, leftFootLimb, leftHandLimb, rightFootLimb],
  );
  const ready: IAutoMovieMotionHumanPosture = crawl(settled);
  const mix: ReturnType<typeof prepareMixHumanPosture> =
    prepareMixHumanPosture(entry, ready);
  const entering: (t: number) => number = params.phases.ratio(
    params.start,
    params.settled,
  );
  return {
    duration: end,
    events: [],
    contacts,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const held: number = Math.min(end, Math.max(0, t));
      if (held >= settled) return crawl(held);
      return mix(entering(held));
    },
  };
}
