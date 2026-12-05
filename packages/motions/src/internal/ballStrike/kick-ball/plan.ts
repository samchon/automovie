import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanKickBall, IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionManner, IAutoMovieMotionHumanPosture, IAutoMovieMotionClock, IAutoMovieMotionHumanPropReader, IAutoMovieRigidTransform, IAutoMovieVector3, IAutoMovieMotionHumanFoot, IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanContactWindow, IAutoMovieMotionHumanJoints, IAutoMovieMotionPropLaunch } from "@automovie/interface";
import { composeMotionHumanAction } from "../../phase-clock/composeMotionHumanAction";
import { humanBaseStill } from "../../stance-preparation/humanBaseStill";
import { humanJointsPulse } from "../../authored-joint-motion/humanJointsPulse";
import { humanLegPhraseSwing } from "../../leg-placement/humanLegPhraseSwing";
import { motionClockPhrase } from "../../staged-motion/partner-sequences/motionClockPhrase";
import { motionManner } from "../../phase-clock/motionManner";
import { motionMannerTime } from "../../phase-clock/motionMannerTime";
import { prepareMotionClock } from "../../floor-support/kneeling/prepareMotionClock";
import { prepareMotionClockThrough } from "../../authored-motion-timing/prepareMotionClockThrough";
import { planStand } from "../../locomotion/planStand";
import { standEntry } from "../../locomotion/standEntry";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanFootRotation } from "../../foot-support/HumanFootRotation";
import { humanFootHeading } from "../../foot-support/humanFootHeading";
import { humanFootPitch } from "../../foot-support/humanFootPitch";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import { prepareHipJoints } from "../../rider-placement/equestrian/prepareHipJoints";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";

import type { IPlaced as IHumanBallPlaced } from "../human-ball/IPlaced";
import { preparePlaced as humanBallPreparePlaced } from "../human-ball/preparePlaced";
import type { IBall as IHumanBallBall } from "../human-ball/IBall";
import { prepareContact as kickBallPrepareContact } from "./prepareContact";
import { CHAMBER as KICK_BALL_CHAMBER } from "./CHAMBER";

/*
 * Kicking the ball prop lying beside the support foot with the instep, from
 * standing: the kicking leg swings back, then through the ball and on.
 *
 * The goal is the foot on the ball: at `stroke` (contact) the kicking foot's
 * toes' joint, the middle of the instep, meets the back of the ball at its
 * centre's height along the kick's direction, the centre and the radius the
 * ball's own (`HumanBall`), the foot plantarflexed `POINT` degrees so the
 * instep faces the ball (Lees and Nolan 1998, J Sports Sci 16:211; Nunome et
 * al. 2002, Med Sci Sports Exerc 34:2028, compare the instep and side-foot
 * kicks). The backswing draws the foot back and up behind the ball (`CHAMBER`,
 * in shank lengths, provisional), the swing
 * (`humanLegPhraseSwing`) passes the contact at speed and runs
 * on through the follow-through along the leg's arc about the hip, at the
 * swing's own angular rate, so the leg keeps its length and the knee its bend
 * instead of locking straight on a placement past reach; with no hold, the knee
 * flexes as the foot returns to its stance. The opposite arm swings out for
 * balance. The support foot stays planted where it stood, so the ball must lie
 * within the kicking leg's reach of its hip; a farther ball is refused with the
 * reach. Phase lengths are provisional, scaled by the manner's tempo. Events:
 * the phrase's `ready` (`backswing`), `strokeStart`, `stroke` (`contact`),
 * `strokeEnd` (`followThrough`), `relax`.
 *
 * With `speed`, the foot meets the prop at the stroke's time and
 * publishes the authored outgoing velocity for that same prop. Both uses retain
 * the planted support foot.
 */

/**
 * Plan a kick.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the prop declares no sized grip, or the ball
 * lies beyond the kicking leg's reach.
 */
export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKickBall.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const m = body.measure;
  const side: AutoMovieHumanSide = context.params.foot ?? "right";

  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    context.params.manner,
  );
  const standing: IAutoMovieMotionHumanPosture = standEntry(context);
  const clock: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: 0.35,
      attack: 0.1,
      follow: 0.15,
      retract: 0.45,
    }),
    modifiers,
    { fixed: ["strokeStart", "stroke"] },
  );
  const speed: number | undefined = context.params.speed;
  const lift: number = context.params.lift ?? 0.3;
  if (speed !== undefined) {
    AutoMovieMotionHumanRefusal.Bound.least("speed", speed, 0, "m/s");
    AutoMovieMotionHumanRefusal.Bound.least("lift", lift, 0, "m/s");
  }
  const strikeAt: number = clock.time("stroke");
  const sampleAt: number =
    context.offset + (speed === undefined ? 0 : strikeAt);
  const ballReader: IAutoMovieMotionHumanPropReader = context.prop(
    context.params.ball,
  );
  const ballFrame: IAutoMovieRigidTransform = ballReader.frame(sampleAt);
  const placed: IHumanBallPlaced = humanBallPreparePlaced(
    ballReader.prop,
    "ball",
  );
  const ball: IHumanBallBall = placed.read(ballFrame);
  const centre: IAutoMovieVector3 = ball.centre;
  const radius: number = ball.radius;
  const heading: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: standing.yaw,
  })({ x: 0, y: 0, z: 1 });
  const toward: IAutoMovieVector3 =
    context.params.target === undefined
      ? heading
      : AutoMovieEngineVector3.subtract(
          context.prepareAim(context.params.target)(sampleAt).point,
          centre,
        );
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: toward.x,
    y: 0,
    z: toward.z,
  });
  const hit: IAutoMovieMotionHumanFoot.IPlacement = kickBallPrepareContact(
    body,
    side,
  )(centre, radius, direction);
  const hips: ReturnType<ReturnType<typeof prepareHipJoints>> =
    prepareHipJoints(body)(standing.root, humanFrameTurn(standing.yaw));
  const hip: IAutoMovieVector3 = side === "left" ? hips.left : hips.right;
  const leg: number = m.thigh + m.shank;
  if (
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(hit.ankle, hip),
    ) > leg
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "ball",
      value: AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(hit.ankle, hip),
      ),
      feasible: { kind: "range", minimum: 0, maximum: leg, unit: "m" },
      reason: `the ball's back lies ${AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(hit.ankle, hip)).toFixed(2)} m from the kicking hip, beyond the leg's ${leg.toFixed(2)} m`,
      fix: "stand nearer the ball (approach it) so that its back lies within the leg's length of the kicking hip",
    });
  const chamber: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: AutoMovieEngineVector3.add(
      hit.ankle,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(direction, -KICK_BALL_CHAMBER.back * m.shank),
        {
          x: 0,
          y: KICK_BALL_CHAMBER.up * m.shank,
          z: 0,
        },
      ),
    ),
    // The shank swings back about the knee from hanging under it at the
    // strike to the chamber, tilting by atan2(back, 1 - up); the foot turns
    // with it, so the ankle keeps the strike's pointed plantarflexion
    // instead of dorsiflexing an unloaded foot on the backswing.
    rotation: HumanFootRotation(
      humanFootHeading(hit.rotation),
      humanFootPitch(hit.rotation) -
        (Math.atan2(KICK_BALL_CHAMBER.back, 1 - KICK_BALL_CHAMBER.up) * 180) / Math.PI,
    ),
  };

  // The swing's turn about the hip from the chamber to the contact, the
  // angle the follow-through goes on turning at, and its axis.
  const back: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    chamber.ankle,
    hip,
  );
  const front: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    hit.ankle,
    hip,
  );
  const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(back, front),
  );
  const swept: number =
    (Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          AutoMovieEngineVector3.dot(back, front) /
            (AutoMovieEngineVector3.length(back) *
              AutoMovieEngineVector3.length(front)),
        ),
      ),
    ) *
      180) /
    Math.PI;
  const end: number = clock.end;
  const support: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const stance: IAutoMovieHumanLimbGoal = (side === "left"
    ? standing.limbs.leftLeg
    : standing.limbs.rightLeg)!;
  // The swing past the contact: its overshoot ratio, its arc about the
  // hip, and the foot's turn back toward the chamber's.
  const through: ReturnType<typeof prepareMotionClockThrough> =
    prepareMotionClockThrough(clock, ["strokeStart", "stroke", "strokeEnd"]);
  const arcTurn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(lateral);
  const legOut: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    hit.ankle,
    hip,
  );
  const retract: ReturnType<typeof prepareMotionClock>["progress"] =
    prepareMotionClock(clock, "relax", "end").progress;
  const turnBack: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
    AutoMovieEngineQuaternion.prepareSlerp(hit.rotation, chamber.rotation);
  // The body stands under the kick, its sway signed in the kicking side's
  // frame, so a left kick mirrors a right one (`stand.plan`).
  const base: IAutoMovieMotionHumanActionPlan = planStand(
    { ...context, params: { hold: end } },
    side,
  );
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    // The kicking foot stands on its stance at the two ends of the swing
    // (`humanLegPhraseSwing`), so it is planted there:
    // the action after the kick keeps it where it landed.
    base: humanBaseStill(end, base.posture(0), [
      {
        part: support === "left" ? "leftFoot" : "rightFoot",
        kind: "plant",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
      ...[0, 1].map(
        (ratio: number): IAutoMovieMotionHumanContactWindow => ({
          part: side === "left" ? "leftFoot" : "rightFoot",
          kind: "plant",
          start: ratio,
          end: ratio,
          support: { kind: "ground" },
        }),
      ),
    ]),
    clock,
    contact: "stroke",
    primitives: [
      humanLegPhraseSwing({
        body,
        clock,
        side,
        stance: {
          ankle: stance.point,
          rotation: stance.rotation ?? humanFrameTurn(standing.yaw),
        },
        chamber: (): IAutoMovieMotionHumanFoot.IPlacement => chamber,
        target: (
          _posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanFoot.IPlacement => {
          // Past the contact the swing reads its placement on the line
          // from the chamber through this target at its overshoot
          // ratio p; the target is set so that point lies on the
          // leg's arc about the hip, turned on by the swing's own angle
          // per unit of ratio.
          const p: number = through(t);
          if (p <= 1) return hit;
          const arc: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            hip,
            AutoMovieEngineQuaternion.rotateVector(
              arcTurn(swept * (p - 1)),
              legOut,
            ),
          );
          // On the way back the knee flexes and the shank swings back as
          // it did into the chamber, so the foot turns toward the
          // chamber's pointed foot with it and the unloaded ankle keeps
          // its plantarflexion.
          return {
            ankle: AutoMovieEngineVector3.add(
              chamber.ankle,
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.subtract(arc, chamber.ankle),
                1 / p,
              ),
            ),
            rotation: turnBack(retract(t)),
          };
        },
      }),
      // The opposite arm swings out for balance (provisional angles).
      humanJointsPulse(
        clock,
        ["start", "stroke"],
        ["relax", "end"],
        (support === "left"
          ? { leftUpperArm: [10, 40, 0] }
          : { rightUpperArm: [10, 40, 0] }) as IAutoMovieMotionHumanJoints.Angles,
      ),
    ],
  });
  if (speed === undefined) return plan;
  const launch: IAutoMovieMotionPropLaunch = {
    prop: context.params.ball,
    time: strikeAt,
    point: ballFrame.position,
    rotation: ballFrame.rotation,
    sphere: {
      radius: ball.radius,
      centre: placed.grip,
    },
    velocity: {
      x: direction.x * speed,
      y: lift,
      z: direction.z * speed,
    },
  };
  return { ...plan, launches: [...(plan.launches ?? []), launch] };
}
