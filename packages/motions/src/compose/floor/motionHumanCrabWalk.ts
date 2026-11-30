import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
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
import { mixHumanPosture } from "../../posture/internal/mixHumanPosture";
import { crabWalkBounds } from "./crabWalkBounds";
import { crabWalkClock } from "./crabWalkClock";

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
export namespace motionHumanCrabWalk {
  /*
   * How long the body takes to settle onto its four supports, seconds:
   * authored.
   */
  export const SETTLE: number = crabWalkClock.SETTLE;

  /*
   * A stride's length, in statures (`crabWalkClock.STRIDE`).
   */
  export const STRIDE: number = crabWalkClock.STRIDE;

  /*
   * How long one stride cycle takes, seconds (`crabWalkClock.CYCLE`).
   */
  export const CYCLE: number = crabWalkClock.CYCLE;

  /*
   * How far above the floor a planted palm's surface lies, metres: the floor
   * contact's skin.
   */
  export const SKIN: number = 0.005;

  /*
   * How high a swinging end lifts, metres (`crabWalkClock.LIFT`).
   */
  export const LIFT: number = crabWalkClock.LIFT;

  /*
   * The trunk and the head over the supports, plain and in a full backbend.
   */
  export const SHAPES: Readonly<Record<Variant, IShape>> = {
    plain: { pitch: -70, arch: 0, neck: 25 },
    backbend: { pitch: -95, arch: 70, neck: -45 },
  };

  /*
   * Plan a crab walk.
   * Parameter context: The action's context.
   * Returns: The plan.
   * On `height` outside what the limbs can hold, on `to`
   * for a non-finite travel, and on `backbend` for a spine that cannot arch
   * that far.
   */
  export function plan<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    params: IAutoMovieMotionHumanBase.ICrabWalk<Instant>,
  ): IAutoMovieMotionHumanActionPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const from: number = params.phases.at(params.from);
    const settled: number = params.phases.at(params.settled);
    const arrived: number = params.phases.at(params.arrived);
    if (!(from < settled && settled < arrived))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "arrived",
        value: params.arrived,
        reason: "the settle and travel need two successive nonempty windows",
        fix: "name distinct opening, settled and arrival instants in order",
      });
    const stature: number = body.measure.stature;
    const height: number = crabWalkBounds.height(
      body.measure,
      params.height ?? 0.22,
    );
    const to: IAutoMovieVector3 = params.to;
    const shape: IShape =
      SHAPES[params.backbend === true ? "backbend" : "plain"];
    const arched: IAutoMovieMotionHumanPosture["joints"] = crabWalkBounds.arch(
      body,
      shape.arch,
    );

    // The travel in the world, and the heading the body takes: the feet lead
    // along it, or the head does.
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      entry.yaw,
    );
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
    const facing: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, yaw);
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
    function root(at: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        { x: at.x, y: height - hip * Math.cos(radians), z: at.z },
        frame({ x: 0, y: 0, z: -hip * Math.sin(radians) }),
      );
    }

    // The four ends' stances: the feet ahead of the hips, the hands behind
    // the shoulders, each a little wider than its girdle.
    const ankle: number =
      body.rest.get("leftFoot")?.y ?? 0.08 * (stature / 1.75);
    const palm: number = SKIN;
    const trunk: number =
      (body.rest.get("leftUpperArm")?.y ?? hip + 0.3 * stature) -
      (body.rest.get("hips")?.y ?? hip);
    // The hands sit well behind the shoulders, so the forearms incline and
    // the wrists extend within their range to lay the palms flat.
    const shoulderBack: number = trunk * Math.sin(-radians) + 0.15 * stature;
    const feetAhead: number = 0.32 * stature;
    const limbs: readonly ILimb[] = [
      {
        limb: "rightArm",
        part: "rightHand",
        phase: 0,
        stance: {
          x: -1.2 * body.measure.shoulderHalfWidth,
          y: palm,
          z: -shoulderBack,
        },
        bend: { x: -0.1, y: 0.25, z: -0.15 },
      },
      {
        limb: "leftLeg",
        part: "leftFoot",
        phase: 0,
        stance: { x: 1.3 * body.measure.hipHalfWidth, y: ankle, z: feetAhead },
        bend: { x: 0.05, y: 0.5, z: -0.1 },
      },
      {
        limb: "leftArm",
        part: "leftHand",
        phase: 0.5,
        stance: {
          x: 1.2 * body.measure.shoulderHalfWidth,
          y: palm,
          z: -shoulderBack,
        },
        bend: { x: 0.1, y: 0.25, z: -0.15 },
      },
      {
        limb: "rightLeg",
        part: "rightFoot",
        phase: 0.5,
        stance: { x: -1.3 * body.measure.hipHalfWidth, y: ankle, z: feetAhead },
        bend: { x: -0.05, y: 0.5, z: -0.1 },
      },
    ];

    // The strides and the clock.
    const clock: crabWalkClock.IClock = crabWalkClock(distance, stature, {
      settled,
      arrived,
      duration: params.phases.duration,
      progress: (seconds: number): number =>
        params.phases.share(params.settled, params.arrived, seconds),
    });
    const cycles: number = clock.cycles;
    const stride: number = clock.stride;
    const duration: number = clock.duration;
    const prepared = limbs.map((limb: ILimb) => {
      const hand =
        limb.part === "leftHand"
          ? "left"
          : limb.part === "rightHand"
            ? "right"
            : undefined;
      const wrist: IAutoMovieMotionHumanHand.IWrist | undefined =
        hand === undefined
          ? undefined
          : HumanHand.place(
              body,
              hand,
              "palm",
              { x: 0, y: 0, z: 0 },
              HumanHand.rotation(hand, { fingers: ahead, palm: DOWN }),
              "flat",
            );
      return {
        ...limb,
        stance: frame(limb.stance),
        bend: frame(limb.bend),
        wrist,
      };
    });
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...HumanHand.shape("left", "flat"),
      ...HumanHand.shape("right", "flat"),
      ...arched,
      neck: [shape.neck, 0, 0],
    };
    function crawl(seconds: number): IAutoMovieMotionHumanPosture {
      const u: number = clock.progress(seconds);
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        pelvis,
        AutoMovieEngineVector3.scale(along, (u / cycles) * distance),
      );
      const goals: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const l of prepared) {
        const [walked, lift] = crabWalkClock.step(clock, l.phase, u);
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            { x: pelvis.x, y: 0, z: pelvis.z },
            AutoMovieEngineVector3.scale(along, walked * stride),
          ),
          AutoMovieEngineVector3.add(l.stance, { x: 0, y: lift, z: 0 }),
        );
        // An end bears only once the body has settled onto its supports.
        const planted: boolean = lift === 0 && seconds >= settled;
        const endpoint: IAutoMovieVector3 =
          l.wrist === undefined
            ? point
            : AutoMovieEngineVector3.add(point, l.wrist.point);
        goals[l.limb] = {
          point: endpoint,
          rotation: l.wrist?.rotation ?? facing,
          bend: AutoMovieEngineVector3.add(endpoint, l.bend),
          planted,
        } satisfies IAutoMovieHumanLimbGoal;
      }
      return {
        root: root(centre),
        yaw,
        pitch: shape.pitch,
        roll: 0,
        joints: { ...joints },
        limbs: goals,
      };
    }

    // The contacts: each end bears between its swings.
    const contacts: IAutoMovieMotionHumanContactWindow[] =
      crabWalkClock.contacts(clock, limbs);
    const ready: IAutoMovieMotionHumanPosture = crawl(settled);
    return {
      duration,
      events: [],
      contacts,
      posture: (seconds: number): IAutoMovieMotionHumanPosture => {
        const t: number = Math.min(duration, Math.max(0, seconds));
        if (t >= settled) return crawl(t);
        return mixHumanPosture(
          entry,
          ready,
          params.phases.share(params.from, params.settled, t),
        );
      },
    };
  }
}

/*
 * The world's down.
 */
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/*
 * One limb of the crawl: its channel, its contact part, its diagonal group and
 * where it stands from the pelvis.
 */
interface ILimb {
  /*
   * The limb's channel.
   */
  limb: AutoMovieHumanLimb;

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
