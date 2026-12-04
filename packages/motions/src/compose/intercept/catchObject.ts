import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbGoalAxisRange,
  IAutoMovieMotionClock,
  IAutoMovieMotionContactFreedomSphere,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanBall } from "../../ballStrike/internal/prepareHumanBall";
import { readHumanBone } from "../../body/internal/readHumanBone";
import type { IHumanPalmOnSphereAxes } from "../../compose/internal/IHumanPalmOnSphereAxes";
import type { IHumanPalmOnSpherePlace } from "../../compose/internal/IHumanPalmOnSpherePlace";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { humanPalmOnSphereAxes } from "../../compose/internal/humanPalmOnSphereAxes";
import { humanPalmOnSphereResolutionOf } from "../../compose/internal/humanPalmOnSphereResolutionOf";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { prepareHumanArmMoveMove } from "../../compose/internal/prepareHumanArmMoveMove";
import { prepareHumanArmTargetOrigin } from "../../compose/internal/prepareHumanArmTargetOrigin";
import { prepareHumanArmTargetTarget } from "../../compose/internal/prepareHumanArmTargetTarget";
import { prepareHumanPalmOnSpherePlace } from "../../compose/internal/prepareHumanPalmOnSpherePlace";
import { prepareHumanTimingAimed } from "../../compose/internal/prepareHumanTimingAimed";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { trajectoryArmAtPace } from "../../compose/internal/trajectoryArmAtPace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanSegmentClock } from "../../perform/internal/HumanSegmentClock";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanContactFreedomCone } from "../../posture/internal/prepareHumanContactFreedomCone";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareHumanHandTarget } from "../../posture/internal/prepareHumanHandTarget";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { HumanGlove } from "./HumanGlove";
import { catchObjectApproach } from "./catchObjectApproach";
import { catchObjectSphereHands } from "./catchObjectSphereHands";
import { prepareCatchObjectFingers } from "./prepareCatchObjectFingers";

/*
 * Catching an object thrown by another action: the hands meet it where its path
 * enters the reach, give with it, and bring it to the chest.
 *
 * The goal is an interception. The throw's prepared motion carries its launch
 * (`IAutoMovieMotionHumanPrepared.launch`), so the path is known in closed form,
 * drag-free.
 * The catch point is where the path first comes within `REACH` arm lengths
 * ahead of the catcher's root along its heading (provisional), and the contact
 * instant the path's time there; a path that never comes so near, or a point
 * the arms cannot reach from the shoulders, is refused. With two hands the
 * palms meet the object side by side on the side it arrives into, thumbs
 * together: the mature two-handed catch, whose palms are adjusted to the
 * flight of the ball (the developmental sequence of two-handed catching;
 * Strohmeyer, Williams and Schaub-George 1991, Res Q Exerc Sport 62:257).
 * Each palm is turned off the object's leading point across its path by the
 * angle at which the palm's half breadth spans the object (sin α = e / r,
 * `HumanHand.halfBreadth`), so each palm's normal opposes the
 * object's velocity as far as the two hands allow and the object moves into
 * both palms at contact, receding from neither. With one hand the palm takes it
 * from behind, facing the way it comes, or with a worn glove (`glove`) the hand
 * turned as that palm would be and moved so the glove's pocket meets it. The
 * fingers start from the turn about the palm's normal (`ROLLS`, upward first)
 * the arm holds at the contact with the least strain
 * (`AutoMovieMotionHumanBend.strain`), and the arm planner turns them on about
 * that normal as the wrist's range needs (`IAutoMovieHumanLimbGoal.freedom`,
 * a sphere's). The
 * ball's size is the ball's own (`ball`, `HumanBall`).
 * The hands travel there on minimum-jerk progress over the aimed movement time
 * to an object of its size (McIntosh et al. 2018,
 * `humanTimingAimed`), arriving at contact; the anticipatory
 * `prepare` instant is 100 ms before impact (Lacquaniti and Maioli 1989, J
 * Neurosci 9:134). The hands move with the object before it arrives (velocity
 * matching): the place they meet it slides along its path at the give's
 * starting speed, so they reach it at contact moving as the give starts, never
 * faster than the object. After contact the hands give `GIVE` along the
 * object's velocity over `GIVE_TIME` (the issue's 0.05 to 0.15 m, provisional)
 * to rest, at a constant deceleration that spreads the impact evenly over the
 * give unless the object arrives slower than its start, which is `secured`, then carry it to before the sternum and hold it. Events: `reach`,
 * `prepare`, `contact`, `secured`, `held`.
 *
 * The catch may start any time up to that `prepare` instant: with the throw, or
 * later, as when the thrower cuts its own throw at the release to catch what it
 * tossed (a juggle, a rhythmic toss).
 *
 * Not yet: hand closure timed by optical expansion (Savelsbergh et al. 1991), a
 * running catch (McLeod and Dienes 1996), a fumble, the catch against the
 * chest, and a held prop handed from the throw.
 */
export namespace catchObject {
  /*
   * Place the catch phases around the flight's contact, on the action clock.
   * Scale the moving spans by the effective tempo. Keep the anticipatory
   * lead and final hold in seconds.
   */
  export function clock(
    contact: number,
    travel: number,
    tempo: number,
    anchor: string,
  ): IAutoMovieMotionClock {
    const precontact: number = contact - 0.1;
    if (precontact < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "partner",
        value: anchor,
        reason: `the catch starts ${(-precontact).toFixed(2)} s too late to prepare`,
        fix: "start the catch at least 0.1 s before the object arrives: with the throw, or cut from the thrower's own throw at its release",
      });
    const reach: number = Math.max(0, contact - travel * tempo);
    const secured: number = contact + GIVE_TIME * tempo;
    const held: number = secured + 0.4 * tempo;
    return motionClock(held + 0.6, [
      { name: "reach", time: reach },
      { name: "prepare", time: Math.max(reach, precontact) },
      { name: "contact", time: contact },
      { name: "secured", time: secured },
      { name: "held", time: held },
    ]);
  }

  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "catchObject";

  /*
   * Cancel table: a secured catch is thrown back, stood with, or walked with.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    ballSport: [
      {
        window: { start: "secured", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.2,
      },
    ],
    throwObject: [
      {
        window: { start: "secured", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.2,
      },
    ],
    stand: [
      {
        window: { start: "secured", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    walk: [
      {
        window: { start: "secured", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
  };

  /*
   * May be performed over a carrier, such as seated or while another action
   * carries the body: it claims only the parts it moves.
   */
  export const overlay: boolean = true;

  /*
   * How far ahead of the root the object is met, arm lengths
   * (`catchObjectApproach.REACH`).
   */
  export const REACH: number = catchObjectApproach.REACH;

  /*
   * The height a self-tossed object is caught at on its way down
   * (`catchObjectApproach.TOSS`).
   */
  export const TOSS: number = catchObjectApproach.TOSS;

  /*
   * How far the hands give with the object after contact, metres (provisional).
   */
  export const GIVE: number = 0.1;

  /*
   * The turns of the fingers about the palm's normal tried on the ball, degrees
   * from upward: the whole way round in steps of 30.
   */
  export const ROLLS: readonly number[] = [
    0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180,
  ];

  /*
   * How long the give takes, seconds (provisional).
   */
  export const GIVE_TIME: number = 0.15;

  /*
   * A staged intercept read from the canonical prop at one authored second.
   */
  export interface IInterception {
    /*
     * The contact's action-local second.
     */
    contact: number;

    /*
     * World velocity immediately before contact, in metres per second.
     */
    speed: IAutoMovieVector3;

    /*
     * The ball's world centre on the action clock up to contact.
     */
    before(t: number): IAutoMovieVector3;

    /* The radius already admitted from the staged ball's grip. */
    radius?: number;

    /*
     * The explicit ungloved two-hand sphere uses its fitted palm material.
     */
    sphereHands?: true;
  }
  /*
   * Plan a catch.
   * Parameter context: The action's context.
   * Parameter interception: An optional realized interception supplied by
   * `stageCatch`.
   * Returns: The plan.
   * When the anchor is not a throw, the ball declares no
   * size, the glove is not worn on the one catching hand or has no pocket,
   * the path never comes within reach, or the catch would start before the
   * action.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams>,
    interception?: IInterception,
  ): IAutoMovieMotionHumanCatchObject.IPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const arm: number = m.upperArm + m.forearm;
    const radius: number =
      interception?.radius ??
      prepareHumanBall(context, context.params.ball, "ball")(context.offset)
        .radius;
    const neutral: IAutoMovieMotionHumanPosture =
      AutoMovieMotionHumanBase.standEntry(context);
    const frame: IAutoMovieMotionHumanFrame = {
      origin: { ...neutral.root, y: 0 },
      yaw: neutral.yaw,
    };

    const timing: IInterception =
      interception ?? catchObjectApproach(context, frame, arm);
    const spherical: boolean = timing.sphereHands === true;
    const contact: number = timing.contact;
    // A staged overlay may meet the ball from a carrier such as an immersed
    // body. Read its shoulders and elbow geometry at the interception.
    const standing: IAutoMovieMotionHumanPosture =
      interception === undefined
        ? neutral
        : (context.carrier?.posture(contact) ??
          (spherical ? context.entry.posture : neutral));
    const meet: IAutoMovieVector3 = timing.before(contact);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      timing.speed,
    );
    // The carrier the catch moves with, when it meets a placed flight: a
    // walking or swimming body carries the hands, the give and the ball it
    // holds with it (`carried`).
    const moving: IAutoMovieMotionHumanActionContext["carrier"] =
      interception === undefined ? undefined : context.carrier;
    const carried = prepareCarried(
      context,
      moving,
      contact,
      spherical ? standing : undefined,
    );
    // Measure the incoming flight relative to the point on the moving body
    // that receives it. Taking the rate on the incoming side also works when
    // contact coincides with the last instant of the carrier.
    const receptionSpeed: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
      if (!spherical || moving === undefined) return timing.speed;
      const lead: number = Math.min(HumanSegmentClock.STEP, contact / 2);
      const before: number = contact - lead;
      return AutoMovieEngineVector3.subtract(
        timing.speed,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(meet, carried(meet, before)),
          1 / lead,
        ),
      );
    })();
    // The way the ball arrives at the catcher: its velocity less the body's,
    // the carrier's root read over the shown pose's rate step
    // (`HumanSegmentClock.STEP`) either side of the contact, so a catcher
    // walking after a ball pushed ahead takes it on the side it closes on. A
    // standing catcher's is the ball's own.
    const arriving: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
      if (spherical)
        return AutoMovieEngineVector3.length(receptionSpeed) > 1e-9
          ? AutoMovieEngineVector3.normalize(receptionSpeed)
          : along;
      const carrier: IAutoMovieMotionHumanActionContext["carrier"] = moving;
      if (carrier === undefined) return along;
      const step: number = HumanSegmentClock.STEP;
      const ahead: IAutoMovieVector3 = carrier.posture(contact + step).root;
      const behind: IAutoMovieVector3 = carrier.posture(
        Math.max(0, contact - step),
      ).root;
      const body: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(ahead, behind),
        1 / (contact + step - Math.max(0, contact - step)),
      );
      return AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(timing.speed, body),
      );
    })();
    const shoulderBones: readonly AutoMovieHumanoidBone[] = [
      "leftUpperArm",
      "rightUpperArm",
    ];
    const bones: IAutoMovieResolvedBones = preparePoseBones(
      body,
      shoulderBones,
    )(prepareResolveHumanPosture(body, shoulderBones)(standing).pose);
    const shoulders: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    )(0.5);
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(meet, shoulders),
    );
    if (distance > arm + m.hand + m.shoulderHalfWidth)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "partner",
        value: context.params.partner,
        reason: `the object passes ${distance.toFixed(2)} m from the shoulders, beyond the arms`,
        fix: "stand on the throw's path, or aim the throw at the catcher",
      });

    const travel: number = prepareHumanTimingAimed(2 * radius)(distance);
    const clock: IAutoMovieMotionClock = catchObject.clock(
      contact,
      travel,
      context.tempo ?? 1,
      context.params.partner,
    );
    const reach: number = clock.time("reach");
    const secured: number = clock.time("secured");
    const duration: number = clock.end;

    // The object: on its path before contact, given with after it, then
    // carried to before the sternum. The give comes to rest on the body, which
    // a carrier moves on meanwhile (`carried`): a give at rest in the world
    // would leave a walking catcher closing on the ball, its arms pressed into
    // its trunk.
    const giveDirection: IAutoMovieVector3 = spherical ? arriving : along;
    const through = prepareMotionClock(clock, "contact", "secured").linear;
    const carrying = prepareMotionClock(clock, "secured", "held").progress;
    function throughGive(t: number): IAutoMovieVector3 {
      if (t < contact) return timing.before(t);
      if (t === contact) return meet;
      return carried(giveLine(gave(through(t))), t);
    }
    function object(
      t: number,
      posture: IAutoMovieMotionHumanPosture,
      carrierPosture?: IAutoMovieMotionHumanPosture,
    ): IAutoMovieVector3 {
      if (t < secured) return throughGive(t);
      return AutoMovieEngineVector3.prepareLerp(
        carried(given, t, carrierPosture),
        chestward(posture),
      )(carrying(t));
    }

    // Each palm on the object's surface: from the sides with two hands, from
    // behind with one.
    const left: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: ORIGIN,
      yaw: spherical ? standing.yaw : frame.yaw,
    })(LEFT);
    const sides: AutoMovieHumanSide[] =
      (context.params.hands ?? "two") === "two"
        ? ["left", "right"]
        : [context.params.hand ?? "right"];
    const pocket: IAutoMovieVector3 | undefined =
      context.params.glove === undefined
        ? undefined
        : HumanGlove.pocket(context, context.params.glove, sides);
    const resolveBefore = prepareResolveHumanPosture(body);
    const reachingFrom: IAutoMovieMotionHumanPosture | undefined =
      spherical && reach > 0 ? moving?.posture(reach) : undefined;
    const reachPose: IAutoMovieMotionHumanEntryState["pose"] =
      reachingFrom === undefined
        ? context.entry.pose
        : resolveBefore(reachingFrom).pose;
    const entryBones: IAutoMovieResolvedBones = preparePoseBones(
      body,
      sides.map((side): AutoMovieHumanoidBone => `${side}Hand`),
    )(reachPose);
    const pocketPoint = preparePocketPoint(pocket);
    const chestward = prepareChestward(body, sides, radius);
    // Two palms side by side on the side the ball arrives into, thumbs
    // together, each turned off the ball's leading point across its path by
    // the angle at which a palm's half breadth spans the ball (sin α = e / r):
    // each palm's normal opposes the ball's velocity as far as the two hands
    // allow, so the ball moves into both palms at contact and recedes from
    // neither. Across is the catcher's left less its part along the path, or
    // the vertical's for a ball flying along the catcher's left.
    const across: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
      const stance: IAutoMovieVector3 = spherical
        ? AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.subtract(
              bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
              bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
            ),
          )
        : left;
      const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        stance,
        AutoMovieEngineVector3.scale(
          arriving,
          AutoMovieEngineVector3.dot(stance, arriving),
        ),
      );
      if (AutoMovieEngineVector3.length(lateral) > 1e-9)
        return AutoMovieEngineVector3.normalize(lateral);
      const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
      return AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          up,
          AutoMovieEngineVector3.scale(
            arriving,
            AutoMovieEngineVector3.dot(up, arriving),
          ),
        ),
      );
    })();
    // The least angle off the leading point a palm takes: where its half
    // breadth spans the ball; a hand without a solid takes the ball from the
    // side.
    const halfBreadths: Partial<Record<AutoMovieHumanSide, number>> = {};
    if (sides.length === 2)
      for (const side of sides) {
        const half: number | undefined = HumanHand.halfBreadth(body, side);
        if (half !== undefined) halfBreadths[side] = half;
      }
    function spread(side: AutoMovieHumanSide): number {
      const half: number | undefined = halfBreadths[side];
      return half === undefined
        ? Math.PI / 2
        : Math.asin(Math.min(1, half / radius));
    }
    function beside(
      side: AutoMovieHumanSide,
      angle: number,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(arriving, Math.cos(angle)),
        AutoMovieEngineVector3.scale(
          across,
          Math.sin(angle) * (side === "left" ? 1 : -1),
        ),
      );
    }
    const fingers = prepareCatchObjectFingers({
      body,
      standing,
      yaw: spherical ? standing.yaw : frame.yaw,
      radius,
      rolls: ROLLS,
      pocketPoint,
    });
    // The hand's attitude at the chest-catch finish: its palm on the ball's
    // side across the catcher's left-right axis, where the ball is carried to
    // before the sternum, the fingers turned by the contact's own law there.
    function finished(
      side: AutoMovieHumanSide,
      shape: IAutoMovieMotionHumanHand.Shape,
      carried: IAutoMovieVector3,
      finger: ReturnType<typeof fingers>,
    ): IAutoMovieQuaternion {
      const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        left,
        side === "left" ? 1 : -1,
      );
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        carried,
        AutoMovieEngineVector3.scale(outward, radius),
      );
      return prepareHumanHandTarget(body, side, outward, {
        surface: "palm",
        shape,
        forward: finger(outward, carried),
        bend: "hang",
      })(standing, point).rotation;
    }
    // A fitted palm lies flat on the ball, its surface the palm solid's
    // calibrated support off it (`catchObjectSphereHands.support`). A bare
    // relaxed hand stands off it where its first part meets the ball, the
    // thumb standing proud of the palm toward it
    // (`catchObjectSphereHands.supportIn`); a glove's pocket meets it by its
    // own correction (`HumanGlove.pocket`).
    const supports: Partial<Record<AutoMovieHumanSide, number>> = {};
    for (const side of sides) supports[side] = supportOf(side);
    function supportOf(side: AutoMovieHumanSide): number {
      if (!spherical)
        return context.params.glove !== undefined
          ? 0
          : (catchObjectSphereHands.prepareSupportIn(
              body,
              side,
              "relaxed",
            )(radius) ?? 0);
      const support: number | undefined = catchObjectSphereHands.prepareSupport(
        body,
        side,
      )(radius);
      if (support === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "ball",
          value: context.params.ball,
          reason: "the palm material has no measured tangent along its normal",
          fix: "use a catcher with an exterior palm surface for this ball",
        });
      return support;
    }
    // A spherical reception centers each hand's rolling band halfway between
    // the first position that clears the other palm and the side of the ball.
    // At the first position there is room only toward the side. Centering the
    // band there spends part of it on the other palm and can exclude a wrist
    // attitude that keeps both hands in contact as they give with the ball.
    function preferred(
      side: AutoMovieHumanSide,
      finger: ReturnType<typeof fingers>,
    ): IPreferredPalm {
      const first: number = spread(side);
      const nominal: IAutoMovieVector3 =
        sides.length === 2
          ? beside(side, spherical ? (first + Math.PI / 2) / 2 : first)
          : arriving;
      const outward: IAutoMovieVector3 = spherical
        ? reachablePalm(side, nominal)
        : nominal;
      const reach: number = radius + supports[side]!;
      const half: number | undefined = halfBreadths[side];
      const optical: number = spherical ? opticalBand(side) : 0;
      const band: number | undefined =
        spherical && half !== undefined
          ? Math.min(
              (Math.asin(Math.min(1, half / reach)) * 180) / Math.PI,
              optical,
            )
          : undefined;
      return {
        point: AutoMovieEngineVector3.add(
          meet,
          AutoMovieEngineVector3.scale(outward, reach),
        ),
        facing: AutoMovieEngineVector3.scale(outward, -1),
        forward: finger(outward, meet),
        ...(band === undefined
          ? {}
          : {
              band,
              incomingBand: Math.min(
                band,
                Math.max(0, optical - angleBetween(nominal, outward)),
              ),
            }),
      };
    }
    // The hemisphere between the spanning angle and the side-on limit
    // leaves each hand its own side of the ball. If the preferred point is
    // outside the arm's link-and-palm reach, start at the nearest point in
    // that optical cap, before the trajectory checks fitted joint reach.
    function reachablePalm(
      side: AutoMovieHumanSide,
      nominal: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      const shoulder: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
      const limit: number =
        armReach(side) +
        AutoMovieEngineVector3.length(
          HumanHand.prepareOffset(body, side, "palm", "flat")().point,
        );
      const reach: number = radius + supports[side]!;
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        shoulder,
        meet,
      );
      if (
        AutoMovieEngineVector3.distance(
          toward,
          AutoMovieEngineVector3.scale(nominal, reach),
        ) <= limit
      )
        return nominal;
      return prepareHumanContactFreedomCone(opticalBand(side))(
        nominal,
        AutoMovieEngineVector3.normalize(toward),
      );
    }
    function armReach(side: AutoMovieHumanSide): number {
      return (
        AutoMovieEngineVector3.length(
          readHumanBone(body, `${side}LowerArm`)!.rest.translation,
        ) +
        AutoMovieEngineVector3.length(
          readHumanBone(body, `${side}Hand`)!.rest.translation,
        )
      );
    }
    // A free roll places the wrist on a circle in the tangent plane of
    // the palm. Aim its offset toward the shoulder, then intersect that
    // wrist's give ray with the arm's outer reach sphere. This bounds the
    // authored give from a reachable wrist without admitting any pose.
    function giveReach(side: AutoMovieHumanSide, at: IPreferredPalm): number {
      const shoulder: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
      const local: IAutoMovieMotionHumanHand.IFrame =
        HumanHand.prepareOffset(body, side, "palm", "flat")();
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        local.normal,
      );
      const depth: number = AutoMovieEngineVector3.dot(local.point, normal);
      const inset: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.cross(local.point, normal),
      );
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        shoulder,
        at.point,
      );
      const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        at.facing,
        AutoMovieEngineVector3.cross(toward, at.facing),
      );
      const from: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.scale(at.facing, -depth),
          toward,
        ),
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.length(tangent) > 1e-9 ? tangent : at.forward,
          ),
          inset,
        ),
      );
      const across: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.cross(from, giveDirection),
      );
      const span: number = armReach(side);
      return across > span
        ? 0
        : Math.sqrt(span * span - across * across) -
          AutoMovieEngineVector3.dot(from, giveDirection);
    }
    function opticalBand(side: AutoMovieHumanSide): number {
      return ((Math.PI / 2 - spread(side)) * 90) / Math.PI;
    }
    // The turns of two palms' contact: first toward the side-on limit, across
    // the ball's path to the catcher's side, then about the ball's path, each
    // square to the preferred contact's direction.
    function turning(side: AutoMovieHumanSide): IHumanPalmOnSphereAxes {
      const outward: IAutoMovieVector3 = beside(side, spread(side));
      const first: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(
          outward,
          AutoMovieEngineVector3.scale(across, side === "left" ? 1 : -1),
        ),
      );
      return {
        first,
        second: AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(first, outward),
        ),
      };
    }
    // A hand's grip on the ball at the family's values (`hand`): the contact
    // moved round the ball (`humanPalmOnSpherePlace`) and the fingers turned
    // about the palm's normal, its outward direction, the target it is placed
    // by, a pocketed catch's correction, and the attitude it meets the ball
    // in.
    const shape: IAutoMovieMotionHumanHand.Shape = spherical
      ? "flat"
      : "relaxed";
    function prepareGrip(
      side: AutoMovieHumanSide,
      at: IHumanPalmOnSpherePlace,
    ): (values: readonly number[]) => IGrip {
      const support: number = supports[side]!;
      // Only two hands that are not fitted to a sphere have a family of places.
      const place =
        sides.length !== 2 || spherical
          ? undefined
          : prepareHumanPalmOnSpherePlace(radius + support, turning(side));
      // The palm target a pocketed catch is corrected through.
      const corrected =
        pocket === undefined
          ? undefined
          : prepareHumanArmTargetTarget(body, side, "palm", "relaxed");
      return (values: readonly number[]): IGrip => {
        const moved: IHumanPalmOnSpherePlace =
          place === undefined ? at : place(at, values[0]!, values[1]!);
        const outward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.scale(moved.facing, -1),
        );
        const prepared: ReturnType<typeof prepareHumanHandTarget> =
          prepareHumanHandTarget(body, side, outward, {
            surface: "palm",
            shape,
            forward: moved.forward,
            // The elbow hangs below the catching hand, a named place, so a read
            // of the moving target never sweeps the elbow afresh.
            bend: "hang",
          });
        return {
          outward,
          reach: radius + support,
          prepared,
          corrected,
          meeting0: prepared(standing, meet).rotation,
        };
      };
    }
    // A hand's target at a grip with the ball's centre at a place and the hand
    // in an attitude: the palm on the ball's surface where the attitude turns
    // the contact's outward direction, or with a glove the pocket on it.
    function prepareAimed({
      outward,
      reach,
      prepared,
      corrected,
      meeting0,
    }: IGrip): (
      posture: IAutoMovieMotionHumanPosture,
      centre: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion | undefined,
    ) => IAutoMovieMotionHumanArmTarget.ITarget {
      const inverse: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.inverse(meeting0);
      return (
        posture: IAutoMovieMotionHumanPosture,
        centre: IAutoMovieVector3,
        rotation: IAutoMovieQuaternion | undefined,
      ): IAutoMovieMotionHumanArmTarget.ITarget => {
        const facing: IAutoMovieVector3 =
          rotation === undefined
            ? outward
            : AutoMovieEngineQuaternion.rotateVector(
                AutoMovieEngineQuaternion.multiply(rotation, inverse),
                outward,
              );
        const back: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.scale(facing, reach),
        );
        const placed: IAutoMovieMotionHumanArmTarget.ITarget = prepared(
          posture,
          back,
        );
        const target: IAutoMovieMotionHumanArmTarget.ITarget =
          rotation === undefined ? placed : { ...placed, rotation };
        if (corrected === undefined) return target;
        return corrected({
          ...target,
          point: pocketPoint(back, target.rotation),
        });
      };
    }
    // A hand's move at the family's values. The chest-catch finish of two
    // hands: through the give and the carry the palms roll from the attitude
    // they met the ball in to the ball's sides across the catcher's left-right
    // axis (`finished`), so the elbows flare as the ball comes to the chest.
    // The attitude is the slerp between the two on the hold's minimum-jerk
    // progress, and the palm stays on the ball's surface where that attitude
    // turns the contact's outward direction.
    const palms: readonly IReceivePalm[] = sides.map(
      (side: AutoMovieHumanSide): IReceivePalm => {
        const finger = fingers(side);
        return { side, finger, at: preferred(side, finger) };
      },
    );
    const reachLimited: boolean =
      spherical &&
      moving === undefined &&
      palms.some(({ at }: IReceivePalm): boolean => at.incomingBand !== at.band);
    // A standing pair near full extension gives along the incoming ray
    // only as far as both wrists can follow it. The 5–15 cm give range
    // retains a minimum cushioning stroke, certified by the arm planner.
    const give: number = reachLimited
      ? Math.max(
          0.05,
          Math.min(
            GIVE,
            ...palms.map(({ side, at }: IReceivePalm): number => giveReach(side, at)),
          ),
        )
      : GIVE;
    const given: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      meet,
      AutoMovieEngineVector3.scale(giveDirection, give),
    );
    const giving: number = secured - contact;
    // Start no faster than the ball or the give's constant-deceleration speed.
    const meeting: number = Math.min(
      AutoMovieEngineVector3.length(receptionSpeed),
      (2 * give) / giving,
    );
    const gave = prepareGave((meeting * giving) / give);
    const giveLine = AutoMovieEngineVector3.prepareLerp(meet, given);
    const shaping = prepareMotionClock(clock, "reach", "prepare").progress;
    const reaching = prepareMotionClock(clock, "reach", "contact").linear;
    const turningIn = prepareMotionClock(
      clock,
      reachLimited ? "secured" : "contact",
      "held",
    ).progress;
    const turnWithGive = spherical
      ? prepareMotionClock(clock, "contact", "secured").progress
      : turningIn;
    const jerk = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
    function weight(t: number): number {
      return jerk(reaching(t));
    }
    function prepareHandAt(
      side: AutoMovieHumanSide,
      finger: ReturnType<typeof fingers>,
      at: IHumanPalmOnSpherePlace,
      turnProgress: (t: number) => number,
    ): (values: readonly number[]) => IAutoMovieMotionHumanPrimitive {
      const grip = prepareGrip(side, at);
      const finish: IAutoMovieQuaternion | undefined =
        sides.length === 2
          ? finished(side, shape, chestward(standing), finger)
          : undefined;
      const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
        prepareHumanArmTargetOrigin(body, side, "palm")(entryBones, {
          origin: (reachingFrom ?? context.entry.posture).root,
          yaw: (reachingFrom ?? context.entry.posture).yaw,
        });
      return (values: readonly number[]): IAutoMovieMotionHumanPrimitive => {
        const held: IGrip = grip(values);
        const aimed = prepareAimed(held);
        const turn =
          finish === undefined
            ? undefined
            : AutoMovieEngineQuaternion.prepareSlerp(held.meeting0, finish);
        // The hand is taken from where the reach begins: before it a carrier's
        // arm and fingers stay its own. Palms fitted to a sphere are flat by
        // `prepare` (Lacquaniti and Maioli 1989), before the arm meets the ball.
        return prepareHumanArmMoveMove({
          ...(spherical ? { shaped: shaping } : {}),
          body,
          side,
          start: reach,
          end: duration,
          origin,
          target: (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieMotionHumanArmTarget.ITarget =>
            // Before contact the hands already move with the ball (velocity
            // matching): the place they meet it slides back along its path at
            // the meeting speed, on the body the carrier moves (`carried`), so
            // they reach it at contact moving as the give starts, and the ball,
            // never slower than they are, runs into them.
            t < contact
              ? aimed(
                  posture,
                  carried(
                    AutoMovieEngineVector3.add(
                      meet,
                      AutoMovieEngineVector3.scale(
                        giveDirection,
                        meeting * (t - contact),
                      ),
                    ),
                    t,
                  ),
                  undefined,
                )
              : aimed(posture, object(t, posture), turn?.(turnProgress(t))),
          weight,
        });
      };
    }
    // Each hand's move: its goal at the values the planner took, and, with
    // two hands, the family it admits (`IAutoMovieHumanLimbGoal.IFamily`): the
    // palm on the ball (`HumanPalmOnSphere`), its contact turned first toward
    // the side-on limit from where the palm's half breadth spans the ball
    // (`spread`, the most opposing), then either way about the ball's path
    // within the palm's covering band, the contact's turns resolved to the
    // model's millimetre on the ball; the fingers' turn about the palm's
    // normal is free (`freedom`). The planner, not the catch, admits or refuses
    // the hold at each. Through contact the ball is in flight, a sphere the
    // arm keeps clear of at every waypoint and between them as both move, so
    // the trajectory's last interval, which ends at the contact, is read too; at
    // the contact the palm meets its surface, and after it the ball is held.
    function hand({
      side,
      finger,
      at,
    }: IReceivePalm): IAutoMovieMotionHumanPrimitive {
      // Palms fitted flat on a sphere move round it continuously within the
      // palm's covering band (`freedom.round` below), which the arm planner
      // reads directly: a discrete family of contact turns, read with the
      // palm's normal held exactly, exhausts its search. Other two-hand
      // catches keep the family.
      const axes: readonly IAutoMovieHumanLimbGoalAxisRange[] =
        sides.length !== 2 || spherical
          ? []
          : [
              {
                from: 0,
                to: 90 - (spread(side) * 180) / Math.PI,
                resolution: humanPalmOnSphereResolutionOf(radius),
                unit: "deg",
              },
              humanPalmOnSphereAxes(body, side, radius)[1] ?? {
                from: 0,
                to: 0,
                resolution: humanPalmOnSphereResolutionOf(radius),
                unit: "deg",
              },
            ];
      // The fingers' turn about the palm's normal is the goal's freedom
      // (`IAutoMovieHumanLimbGoal.freedom`, a sphere's): a palm on a ball
      // fixes only its normal through the centre, so the arm planner turns
      // the hand about the normal through the contact as the arm needs, one
      // hand or two.
      // Fitted palms may also move round the ball, from the centre to the
      // palm's surface, within the arc the palm's half breadth spans there
      // (`humanPalmOnSphereAxes`'s band).
      const reach: number = radius + supports[side]!;
      const freedom: IAutoMovieMotionContactFreedomSphere = {
        type: "sphere",
        normal: AutoMovieEngineVector3.normalize(
          HumanHand.prepareOffset(body, side, "palm", shape)().normal,
        ),
        ...(at.incomingBand === undefined
          ? {}
          : { round: { radius: reach, band: at.incomingBand } }),
      };
      const rolled: number = (at.band ?? 0) - (at.incomingBand ?? 0);
      // Once the ball is held, a palm that came in at the optical limit can
      // spend the original material band as it leaves the incoming cap.
      const handAt = prepareHandAt(
        side,
        finger,
        at,
        rolled > 0 && !reachLimited ? turnWithGive : turningIn,
      );
      function freedomAt(t: number): IAutoMovieMotionContactFreedomSphere {
        if (freedom.round === undefined || rolled <= 0 || t <= contact)
          return freedom;
        return {
          ...freedom,
          round: {
            radius: reach,
            band: freedom.round.band + rolled * turnWithGive(t),
          },
        };
      }
      const own = side === "left" ? LEFT_ARM : RIGHT_ARM;
      const key: string = `catchObject:${side}`;
      const owner: object = {};
      const first: readonly number[] = axes.map(
        (axis: IAutoMovieHumanLimbGoalAxisRange): number => axis.from,
      );
      const nominal: IAutoMovieMotionHumanPrimitive = handAt(first);
      const nominalWrite = prepareWrite(nominal.write);
      function prepareWrite(
        write: IAutoMovieMotionHumanPrimitive["write"],
      ): IAutoMovieMotionHumanPrimitive["write"] {
        return (posture, t, read, projection, evaluation) => {
          const written = write(posture, t, read, projection, evaluation);
          const goal = own.read(written.limbs);
          if (goal === undefined) return written;
          // Read the ball on its flight, then where the hands give with and
          // carry it. A fitted palm closes on it exactly at contact.
          return {
            ...written,
            limbs: own.write(written.limbs, {
              ...goal,
              clearExternal: [
                ...(goal.clearExternal ?? []),
                ball(object(t, posture)),
              ],
              ...(spherical && t === contact ? { touch: true as const } : {}),
              ...(goal.rotation === undefined ? {} : { freedom: freedomAt(t) }),
            }),
          };
        };
      }
      function prepare(
        values: readonly number[],
      ): IAutoMovieMotionHumanPrimitive["write"] {
        return first.every((value, axis) => value === values[axis])
          ? nominalWrite
          : prepareWrite(handAt(values).write);
      }
      if (axes.length === 0) return { ...nominal, write: nominalWrite };
      return {
        ...nominal,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
          read?: IAutoMovieMotionHumanPrimitive.Reader,
          projection?: IAutoMovieMotionHumanPosture.Projection,
          evaluation?: IAutoMovieMotionHumanEvaluation,
        ): IAutoMovieMotionHumanPosture => {
          const write: IAutoMovieMotionHumanPrimitive["write"] =
            evaluation?.armChoices?.get(owner) ?? nominalWrite;
          const written: IAutoMovieMotionHumanPosture = write(
            posture,
            t,
            read,
            projection,
            evaluation,
          );
          const goal: IAutoMovieHumanLimbGoal | undefined = own.read(
            written.limbs,
          );
          if (goal === undefined) return written;
          const family: IAutoMovieHumanLimbGoal.IPreparedFamily = {
            key,
            axes,
            owner,
            prepare,
            atPrepared: (candidate) =>
              own.read(
                candidate(posture, t, read, projection, evaluation).limbs,
              )!,
          };
          return {
            ...written,
            limbs: own.write(written.limbs, { ...goal, family }),
          };
        },
      };
    }
    const ball = prepareBall(context.params.ball, radius);

    const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
      context,
      duration,
    );
    // The arm before the catch: the carrier's own as the reach begins,
    // its goal for this arm stripped, or the entry's when nothing carries
    // or the reach begins as the catch is entered. Entered there, the arm is
    // where it is shown (an earlier overlay's, a dribble's push), not where
    // the carrier would hold it: planned from the carrier's arm, the hand
    // would go out to that place and back to the ball.
    function before(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanEntryState["pose"] {
      const carried: IAutoMovieMotionHumanPosture | undefined =
        reach <= 0 ? undefined : context.carrier?.posture(reach);
      if (carried === undefined) return context.entry.pose;
      const { leftArm, rightArm, ...legs } = carried.limbs;
      const other: IAutoMovieMotionHumanPosture["limbs"] =
        side === "left"
          ? { ...(rightArm === undefined ? {} : { rightArm }) }
          : { ...(leftArm === undefined ? {} : { leftArm }) };
      return resolveBefore({
        ...carried,
        limbs: { ...legs, ...other },
      }).pose;
    }
    // Each catching arm is one admitted trajectory over where its goal is
    // written, from the reach through the contact, the give and the carry,
    // at the law's own pace, never refitted per second. The instants the law
    // states the hand at (formed by `prepare`, at rest on the body at
    // `secured`, before the chest at `held`) are its knots, instants of the
    // trajectory's grid (`ISpan.knots`), so the hand is played there as stated,
    // not between two frames.
    const knots: number[] = (["prepare", "secured", "held"] as const)
      .map((name: "prepare" | "secured" | "held"): number => clock.time(name))
      .filter((t: number): boolean => t > reach && t < duration);
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: reach,
      ready: contact,
      relax: duration,
      end: duration,
      knots,
    };
    const goals: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base,
      clock,
      contact: "contact",
      // Each arm's move owns its hand channel and shapes its palm.
      primitives: palms.map(hand),
    });
    const composed: IAutoMovieMotionHumanActionPlan = spherical
      ? trajectoryArmAtPace(
          { body, entry: context.entry },
          goals,
          "left",
          span,
          "right",
        )
      : sides.reduce(
          (
            plan: IAutoMovieMotionHumanActionPlan,
            side: AutoMovieHumanSide,
          ): IAutoMovieMotionHumanActionPlan =>
            trajectoryArmAtPace(
              { body, entry: { pose: before(side) } },
              plan,
              side,
              span,
            ),
          goals,
        );
    // The ball follows the sternum and heading. Keep the catch's arm and hand
    // writers outside this demand, including at the last instant of the hold.
    const chestAt: IAutoMovieMotionHumanActionPlan.Read =
      composed.preparePosture?.(["root", "trunk"]) ?? composed.posture;
    function path(t: number): IAutoMovieVector3 {
      if (t < secured) return throughGive(t);
      const posture: IAutoMovieMotionHumanPosture = chestAt(t);
      // Within the action, the same read carries the spherical give: the
      // catch writes neither the carrier's root nor its yaw.
      return object(t, posture, t <= duration ? posture : undefined);
    }
    return {
      ...composed,
      object: path,
    };
  }
}

/*
 * The origin of a heading's directions.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * The performer's left.
 */
const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/*
 * The body the carrier moves, at a second of the action, before the contact as
 * after it: its root's place and heading (`AutoMovieMotionHumanFrame`), turned
 * about the vertical only, so a turning walker turns the ball it gives with
 * while the pelvis's sway in gait does not rock it.
 */
function prepareBodyAt(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams>,
): (t: number) => IAutoMovieRigidTransform {
  const rootAt = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "root" },
  });
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  return (t: number): IAutoMovieRigidTransform => {
    const root: IAutoMovieRigidTransform = rootAt(t);
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      root.rotation,
      ahead,
    );
    return {
      position: root.position,
      rotation: turn((Math.atan2(forward.x, forward.z) * 180) / Math.PI),
    };
  };
}

/*
 * A point stated on the body at the contact, carried to where the body the
 * carrier moves holds it at a second: the same place on the body, translated
 * and turned with it. The point itself without a carrier.
 */
function prepareCarried(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams>,
  moving: IAutoMovieMotionHumanActionContext["carrier"],
  contact: number,
  stance?: IAutoMovieMotionHumanPosture,
): (
  point: IAutoMovieVector3,
  t: number,
  posture?: IAutoMovieMotionHumanPosture,
) => IAutoMovieVector3 {
  if (moving === undefined)
    return (point: IAutoMovieVector3): IAutoMovieVector3 => point;
  if (stance !== undefined) {
    const turn = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    });
    return (
      point: IAutoMovieVector3,
      t: number,
      posture?: IAutoMovieMotionHumanPosture,
    ): IAutoMovieVector3 => {
      const to: IAutoMovieMotionHumanPosture = posture ?? moving.posture(t);
      return AutoMovieEngineVector3.add(
        to.root,
        AutoMovieEngineQuaternion.rotateVector(
          turn(to.yaw - stance.yaw),
          AutoMovieEngineVector3.subtract(point, stance.root),
        ),
      );
    };
  }
  const bodyAt = prepareBodyAt(context);
  const from: IAutoMovieRigidTransform = bodyAt(contact);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    from.rotation,
  );
  return (point: IAutoMovieVector3, t: number): IAutoMovieVector3 => {
    const to: IAutoMovieRigidTransform = bodyAt(t);
    return AutoMovieEngineVector3.add(
      to.position,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(to.rotation, inverse),
        AutoMovieEngineVector3.subtract(point, from.position),
      ),
    );
  };
}

/*
 * The angle between two unit directions, degrees.
 */
function angleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return (
    (Math.atan2(
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(a, b)),
      AutoMovieEngineVector3.dot(a, b),
    ) * 180) /
    Math.PI
  );
}

/*
 * How much of the give is done at `u` of it: the cubic from the meeting speed
 * to rest (Hermite: s(0) = 0, s'(0) = meeting, s(1) = GIVE, s'(1) = 0), the
 * constant deceleration 2u - u² when the meeting speed is the give's own.
 */
function prepareGave(lead: number): (u: number) => number {
  const square: number = 3 - 2 * lead;
  const cube: number = lead - 2;
  return (u: number): number => lead * u + square * u * u + cube * u * u * u;
}

/*
 * The hand on the ball: its palm's target, or with a glove the palm's turn
 * moved so the pocket meets the ball.
 */
function preparePocketPoint(
  pocket: IAutoMovieVector3 | undefined,
): (
  back: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  if (pocket === undefined)
    return (back: IAutoMovieVector3): IAutoMovieVector3 => back;
  return (
    back: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.subtract(
      back,
      AutoMovieEngineQuaternion.rotateVector(rotation, pocket),
    );
}

/*
 * Where the ball is carried to, at the sternum's height: where the holding
 * forearms lie level ahead of upper arms hanging beside the trunk. Its palms
 * are then the forearm and half a hand ahead of the shoulder joints, which sit
 * at the chest's mid-depth. Two palms hold the ball's sides there, before the
 * sternum. One palm holds it from behind, so the ball is a radius farther out,
 * and it lies before that hand's shoulder, so the upper arm hangs rather than
 * crossing the trunk.
 */
function prepareChestward(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  radius: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const region = prepareHumanTrunkRegion({ body, region: "sternum" });
  const palms: number = m.forearm + m.hand / 2 - m.chestDepth / 2;
  const one: boolean = sides.length === 1;
  const out: number = one ? palms + radius : palms;
  const aside: number = one
    ? (sides[0] === "left" ? 1 : -1) * m.shoulderHalfWidth
    : 0;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const sternum: ReturnType<typeof region> = region(posture);
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        sternum.point,
        AutoMovieEngineVector3.scale(sternum.normal, out),
      ),
      AutoMovieEngineVector3.scale(
        prepareHumanFramePoint({ origin: ORIGIN, yaw: posture.yaw })(LEFT),
        aside,
      ),
    );
  };
}

/*
 * The ball as a sphere at its centre.
 */
function prepareBall(
  subject: string,
  radius: number,
): (
  centre: IAutoMovieVector3,
) => IAutoMovieMotionHumanColliders.IExternal {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const shapes: IAutoMovieMotionHumanColliders.IExternal["shapes"] = [
    {
      kind: "sphere",
      id: "ball",
      material: "ball",
      radius,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation },
    },
  ];
  return (
    centre: IAutoMovieVector3,
  ): IAutoMovieMotionHumanColliders.IExternal => ({
    subject,
    part: "ball",
    pose: { position: centre, rotation },
    shapes,
  });
}

/*
 * An arm's goal among a posture's limbs.
 */
interface IArm {
  read: (
    limbs: IAutoMovieMotionHumanPosture["limbs"] | undefined,
  ) => IAutoMovieHumanLimbGoal | undefined;
  write: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture["limbs"];
}

const LEFT_ARM: IArm = {
  read: (limbs) => limbs?.leftArm,
  write: (limbs, leftArm) => ({ ...limbs, leftArm }),
};

const RIGHT_ARM: IArm = {
  read: (limbs) => limbs?.rightArm,
  write: (limbs, rightArm) => ({ ...limbs, rightArm }),
};

/*
 * One hand's grip on the ball at a contact angle: the palm's outward direction
 * from the ball's centre, the palm surface's distance from that centre, the
 * target it is placed by, a pocketed catch's correction, and the attitude it
 * meets the ball in.
 */
interface IGrip {
  outward: IAutoMovieVector3;
  reach: number;
  prepared: ReturnType<typeof prepareHumanHandTarget>;
  corrected: ReturnType<typeof prepareHumanArmTargetTarget> | undefined;
  meeting0: IAutoMovieQuaternion;
}

/*
 * The preferred palm point and the remaining turn within its optical cap.
 *
 * Recentring leaves only the portion of the swing band whose full cone lies
 * inside the original bounds. Turning about the palm normal remains free.
 */
interface IPreferredPalm extends IHumanPalmOnSpherePlace {
  band?: number;
  incomingBand?: number;
}

/*
 * One arm's preferred material contact and its finger orientation reader.
 */
interface IReceivePalm {
  side: AutoMovieHumanSide;
  at: IPreferredPalm;
  finger: ReturnType<ReturnType<typeof prepareCatchObjectFingers>>;
}
