import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionTarget,
  IAutoMovieSolveHalfPlaneProgram,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanArmTargetGoal } from "../../arm-targeting/prepareHumanArmTargetGoal";
import { prepareHumanBalanceAlong } from "../../balance-reading/prepareHumanBalanceAlong";
import { prepareHumanBalanceSupport } from "../../balance-reading/prepareHumanBalanceSupport";
import { prepareHumanTrunkPoseIncline } from "../../trunk-pose/prepareHumanTrunkPoseIncline";
import { STAND_DROP } from "../../locomotion/STAND_DROP";
import { prepareStandFeet } from "../../foot-support/prepareStandFeet";
import { prepareStandingLegs } from "../../foot-support/prepareStandingLegs";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { HUMAN_POSTURE_KNEE } from "../../body-kinematics/HUMAN_POSTURE_KNEE";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { prepareLowerHumanPosture } from "../../body-kinematics/prepareLowerHumanPosture";
import { prepareBraceArms } from "./prepareBraceArms";
import { prepareBraceBody } from "./prepareBraceBody";
import { prepareBraceHandTargets } from "../../body-kinematics/prepareBraceHandTargets";
import { prepareGroundedBalance } from "../../balance-reading/prepareGroundedBalance";
import type { IScope as IBraceBodyScope } from "./brace-body/IScope";
import type { BodyAt as BraceBodyBodyAt } from "./brace-body/BodyAt";
import { contact as humanSupportFrameContact } from "../../carrier-support/human-support-frame/contact";

/**
 * Bracing for an expected impact, push or a falling body: the stance widens and
 * staggers along the line of the coming force, the body lowers and leans into
 * it, and the hands come up in front, all set before the force arrives.
 *
 * People preparing for a predictable perturbation adjust their posture in
 * advance, anticipatory postural adjustments (Massion 1992, Prog Neurobiol
 * 38:35): they enlarge the base of support along the expected force, lower the
 * centre of mass and lean against the force, keeping the feet in place once set
 * (Horak and Nashner 1986, J Neurophysiol 55:1369; Maki and McIlroy 1997, Phys
 * Ther 77:488, on changing the base of support). The goals: the foot on the
 * side away from the force steps back along the force's line by `STAGGER` leg
 * lengths and out until the feet stand a shoulder width apart (a staggered,
 * wider base); the pelvis drops until the knees flex `KNEE` degrees over the
 * middle of the new base, then shifts over the soles to preserve directional
 * support margins. A requested hip or lumbar correction uses the actual
 * bearing sole or soles. The trunk inclines 10 degrees toward the force; and
 * both palms come up ahead of the chest's front surface (its sternum region)
 * along the force, facing it for an `impact` or a `push`, turned up and lower
 * to receive a `catchBody`. The arms rise from the entry's and hold the palms
 * there as one trajectory planned clear of the body
 * (`AutoMovieMotionHumanArmPlanned`, through `gestureHands.planned`), so no
 * forearm passes through the trunk on the way. Step size, drop and lean have no
 * measured source (Massion describes the adjustments, not these magnitudes).
 * The rear foot swings with a 3 cm lift and lands flat at the authored set
 * instant. An unweighted hold reuses that prepared body.
 *
 * The force comes from `toward` (a person, prop or point the force comes from)
 * or from straight ahead when absent.
 *
 * Parameter context: The occurrence's context.
 * Parameter props: The authored clock, force source and balance window.
 * Returns: The prepared posture and its contacts.
 */
export function prepareBrace(
  context: IAutoMovieMotionHumanActionContext,
  props: IBrace,
): IHumanPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const { end, set, balanceWindow }: IBrace = props;
  const window: IAutoMovieMotionHumanBalance.Window = balanceWindow ?? null;
  const yaw: number = context.entry.posture.yaw;
  const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> = prepareStandFeet(
    body,
  )(context.entry, yaw).flat;
  const turned: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });
  const middle: IAutoMovieVector3 = {
    x: (feet.left.x + feet.right.x) / 2,
    y: 0,
    z: (feet.left.z + feet.right.z) / 2,
  };

  // The force's line: toward the source, on the floor.
  const source: IAutoMovieVector3 =
    props.toward === undefined
      ? prepareHumanFramePoint({ origin: middle, yaw })({ x: 0, y: 0, z: 1 })
      : context.prepareAim(props.toward)(context.offset).point;
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: source.x - middle.x,
    y: 0,
    z: source.z - middle.z,
  });
  const left: IAutoMovieVector3 = turned({ x: 1, y: 0, z: 0 });

  // The foot farther from the source steps back along the line and out.
  const back: AutoMovieHumanSide =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(feet.left, feet.right),
      toward,
    ) < 0
      ? "left"
      : "right";
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    left,
    back === "left" ? 1 : -1,
  );
  const leg: number = m.thigh + m.shank;
  const across: number = Math.abs(
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(feet.left, feet.right),
      out,
    ),
  );
  const widen: number = Math.max(0, 2 * m.shoulderHalfWidth - across);
  const placed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    feet[back],
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(toward, -STAGGER * leg),
      AutoMovieEngineVector3.scale(out, widen),
    ),
  );
  const swing: IBraceBodyScope["swing"] = {
    start: set - SWING_SHARE * set,
    end: set,
  };
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function prepareFootAt(side: AutoMovieHumanSide): (t: number) => IPlanFootAt {
    const standing: IAutoMovieVector3 = feet[side];
    const landing: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
      AutoMovieEngineVector3.prepareLerp(standing, placed);
    const stepping: boolean = side === back;
    return (t: number): IPlanFootAt => {
      if (!stepping || t < swing.start)
        return { ankle: standing, planted: true };
      if (swing.end <= t) return { ankle: placed, planted: true };
      const u: number = (t - swing.start) / (swing.end - swing.start);
      const ankle: IAutoMovieVector3 = landing(share(u));
      return {
        ankle: { ...ankle, y: ankle.y + LIFT * Math.sin(Math.PI * u) },
        planted: false,
      };
    };
  }
  const footAt: IBraceBodyScope["footAt"] = {
    left: prepareFootAt("left"),
    right: prepareFootAt("right"),
  };

  // The pelvis settles over the new base, lowered; the trunk leans into the force.
  const centre: IAutoMovieVector3 = turned({
    x:
      (body.rest[AutoMovieEngineBoneIndex.leftFoot]!.x +
        body.rest[AutoMovieEngineBoneIndex.rightFoot]!.x) /
      2,
    y: 0,
    z:
      (body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z +
        body.rest[AutoMovieEngineBoneIndex.rightFoot]!.z) /
      2,
  });
  const settled: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    feet[back === "left" ? "right" : "left"],
    placed,
  )(0.5);
  const start: IAutoMovieVector3 = context.entry.posture.root;
  const bent: number = Math.sqrt(
    m.thigh * m.thigh +
      m.shank * m.shank +
      2 * m.thigh * m.shank * Math.cos((KNEE * Math.PI) / 180),
  );
  const lean: number = LEAN;
  const forward: number =
    (Math.atan2(toward.x, toward.z) * 180) / Math.PI - yaw;
  const upright: IAutoMovieMotionHumanPosture["joints"] = body.upright.joints;
  const relaxed: IAutoMovieMotionHumanPosture["joints"] = {
    ...body.relaxed,
    ...upright,
  };
  const legsAt: ReturnType<ReturnType<typeof prepareStandingLegs>> =
    prepareStandingLegs(body)(yaw);
  const bearing: number = Math.cos((forward * Math.PI) / 180);

  const requests: ReturnType<typeof prepareBraceHandTargets> =
    prepareBraceHandTargets({
      body,
      m,
      kind: props.kind,
      toward,
      left,
      AHEAD,
      SPREAD,
      RECEIVE,
      ELBOW_OUT,
    });

  // Fit the set key against the sole outline and the mass of the raised arms.
  const goal: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
    const tilt: ReturnType<ReturnType<typeof prepareHumanTrunkPoseIncline>> =
      prepareHumanTrunkPoseIncline()(relaxed, lean * bearing);
    const lowerOnto: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
      prepareLowerHumanPosture(body)(HUMAN_POSTURE_KNEE);
    function setAt(root: IAutoMovieVector3): IAutoMovieMotionHumanPosture {
      return lowerOnto({
        root,
        yaw,
        pitch: tilt.pitch,
        roll: 0,
        joints: tilt.joints,
        limbs: legsAt(root, {
          left: back === "left" ? placed : feet.left,
          right: back === "right" ? placed : feet.right,
        }),
      });
    }
    const at: IAutoMovieVector3 = {
      x: settled.x - centre.x,
      y: settled.y - m.ankleHeight - STAND_DROP - (leg - bent),
      z: settled.z - centre.z,
    };
    const initial: IAutoMovieMotionHumanPosture = setAt(at);
    const [leftTarget, rightTarget]: IAutoMovieMotionHumanArmTarget.ISided[] =
      requests(initial);
    const leftArm: ReturnType<ReturnType<typeof prepareHumanArmTargetGoal>> =
      prepareHumanArmTargetGoal(body, "left")(leftTarget!);
    const rightArm: ReturnType<ReturnType<typeof prepareHumanArmTargetGoal>> =
      prepareHumanArmTargetGoal(body, "right")(rightTarget!);
    const supportOf: ReturnType<typeof prepareHumanBalanceSupport> =
      prepareHumanBalanceSupport(body);
    const support: IAutoMovieMotionHumanBalance.ISupport = supportOf({
      ...initial,
      limbs: { ...initial.limbs, leftArm, rightArm },
    });
    const shift: IAutoMovieVector3 = braceSupportShift(
      supportOf(context.entry.posture),
      support,
      left,
      AutoMovieEngineVector3.scale(toward, -1),
      leg,
    );
    return setAt(AutoMovieEngineVector3.add(at, shift)).root;
  })();

  const adjust: ReturnType<typeof prepareGroundedBalance> =
    prepareGroundedBalance(body, window, (t: number) =>
      t > swing.start && t < swing.end
        ? [back === "left" ? "right" : "left"]
        : ["left", "right"],
    );

  const bodyAt: BraceBodyBodyAt = prepareBraceBody({
    body,
    end,
    yaw,
    start,
    goal,
    relaxed,
    lean,
    bearing,
    footAt,
    legsAt,
    adjust,
    window,
    swing,
    back,
  });
  const written: ReturnType<typeof prepareBraceArms> = prepareBraceArms({
    context,
    body,
    end,
    bodyAt,
    set,
    requests,
  });
  const rear: FootPart = back === "left" ? "leftFoot" : "rightFoot";
  const front: FootPart = back === "left" ? "rightFoot" : "leftFoot";
  const rearSupport: IAutoMovieMotionHumanContactWindow.ISupport =
    humanSupportFrameContact(context, rear);
  const contacts: readonly IAutoMovieMotionHumanContactWindow[] = [
    {
      part: front,
      kind: "plant",
      start: 0,
      end: 1,
      support: humanSupportFrameContact(context, front),
    },
    {
      part: rear,
      kind: "plant",
      start: 0,
      end: swing.start / end,
      support: rearSupport,
    },
    {
      part: rear,
      kind: "plant",
      start: set / end,
      end: 1,
      support: rearSupport,
    },
  ];
  // Reuse the settled stance unless an explicit balance window owns it.
  const held: IAutoMovieMotionHumanPosture | undefined =
    window === null ? bodyAt(set) : undefined;
  return {
    end,
    events: [],
    contacts,
    hands: ["left", "right"],
    ...(balanceWindow === undefined ? {} : { balanceWindow }),
    posture: (t: number): IAutoMovieMotionHumanPosture =>
      written(held !== undefined && t >= set ? held : bodyAt(t), t),
  };
}

/**
 * Knee flexion of the set posture, degrees (provisional: a slightly bent
 * ready stance, read from no measured source).
 */
const KNEE: number = 25;

/**
 * How far the rear foot steps back along the force's line, leg lengths
 * (provisional).
 */
const STAGGER: number = 0.3;

/**
 * The swing's share of the lead to the set. The everyday lead is 0.5 s,
 * giving a 0.4 s swing (Perry and Burnfield 2010, Gait Analysis, ch. 1;
 * Pachi and Ji 2005, Struct Eng 83(3):36).
 */
const SWING_SHARE: number = 0.8;

/**
 * The stepping foot's lift at mid-swing, metres (provisional: a shuffle's
 * clearance, read from no measured source).
 */
const LIFT: number = 0.03;

/**
 * The trunk's inclination into a force from straight ahead, degrees
 * (provisional).
 */
const LEAN: number = 10;

/**
 * How far ahead of the sternum the palms come up, a share of the arm (upper
 * arm and forearm) (provisional: the elbows bent, not reaching).
 */
const AHEAD: number = 0.55;

/**
 * How far out from the sternum each palm stands, a share of the half shoulder
 * width (provisional: just inside the shoulders).
 */
const SPREAD: number = 0.9;

/**
 * How far below the sternum the palms come to receive a falling body, a share
 * of stature (provisional).
 */
const RECEIVE: number = 0.1;

/**
 * The elbows' outward hint, a share of the upper arm (provisional: read from
 * no measured source).
 */
const ELBOW_OUT: number = 0.2;

/**
 * Aim the mass centre at the centroid of the set hull while preserving the
 * old directional reaches. Each hull edge moves inward by the greatest
 * outward projection of those reaches. The original hull stays hard if the
 * inset has no feasible point.
 */
function braceSupportShift(
  entry: IAutoMovieMotionHumanBalance.ISupport,
  set: IAutoMovieMotionHumanBalance.ISupport,
  left: IAutoMovieVector3,
  back: IAutoMovieVector3,
  radius: number,
): IAutoMovieVector3 {
  const hull: IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D()(set.points);
  if (hull.length < 3) return { x: 0, y: 0, z: 0 };
  const reaches: IAutoMovieVector3[] = [];
  for (const direction of [
    left,
    AutoMovieEngineVector3.scale(left, -1),
    back,
  ]) {
    const margin: number = prepareHumanBalanceAlong(entry.points, direction)(
      entry.centre,
    );
    if (Number.isFinite(margin) && margin > 0)
      reaches.push(
        AutoMovieEngineVector3.scale(
          direction,
          margin + AutoMovieEngineFilmTolerance.SLIP,
        ),
      );
  }
  const boundary: IAutoMovieSolveHalfPlaneProgram.ILine[] = [];
  const inset: IAutoMovieSolveHalfPlaneProgram.ILine[] = [];
  let areaTwice: number = 0;
  let momentX: number = 0;
  let momentZ: number = 0;
  for (const [i, start] of hull.entries()) {
    const end: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
    const length: number = Math.hypot(end.x - start.x, end.z - start.z);
    const x: number = (end.x - start.x) / length;
    const z: number = (end.z - start.z) / length;
    const outward: number = Math.max(
      0,
      ...reaches.map((reach) => z * reach.x - x * reach.z),
    );
    const direction: IAutoMovieSolveHalfPlaneProgram.IPoint = { x, y: z };
    const point: IAutoMovieSolveHalfPlaneProgram.IPoint = {
      x: start.x - set.centre.x,
      y: start.z - set.centre.z,
    };
    // Signed triangles about the trial mass centre give the area centroid.
    const nextX: number = end.x - set.centre.x;
    const nextZ: number = end.z - set.centre.z;
    const twice: number = point.x * nextZ - point.y * nextX;
    areaTwice += twice;
    momentX += twice * (point.x + nextX);
    momentZ += twice * (point.y + nextZ);
    boundary.push({ point, direction });
    inset.push({
      point: { x: point.x - z * outward, y: point.y + x * outward },
      direction,
    });
  }
  if (!(areaTwice > 0)) return { x: 0, y: 0, z: 0 };
  const { point }: IAutoMovieSolveHalfPlaneProgram.IResult =
    AutoMovieEngineMath.solveHalfPlaneProgram(
      [...boundary, ...inset],
      radius,
      { x: momentX / (3 * areaTwice), y: momentZ / (3 * areaTwice) },
      boundary.length,
    );
  return { x: point.x, y: 0, z: point.y };
}

/** The set boundary and end on the command's clock, and the prepared options. */
interface IBrace {
  set: number;
  end: number;
  kind: IAutoMovieMotionHumanBase.IBrace["kind"];
  toward: IAutoMovieMotionTarget | undefined;
  balanceWindow?: IAutoMovieMotionHumanBalance.Window;
}

type FootPart = "leftFoot" | "rightFoot";

/**
 * The record of `IPlanFootAt`'s site.
 */
type IPlanFootAt = { ankle: IAutoMovieVector3; planted: boolean };
