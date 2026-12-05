import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrossing,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStepVault,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  ISupportTrajectoryTrajectory,
} from "../support-contacts/ISupportTrajectoryTrajectory";
import { planSupport } from "../support-contacts/planSupport";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { prepareCrossingClearance } from "../terrain/prepareCrossingClearance";
import { prepareVaultArmFrames } from "../terrain/prepareVaultArmFrames";
import { stepVaultSupport } from "../terrain/stepVaultSupport";
import { prepareRead as crossingSurfacePrepareRead } from "../terrain/crossing-surface/prepareRead";
import type { IExtent as ICrossingSurfaceExtent } from "../terrain/crossing-surface/IExtent";
import { admitTop as planNamedVaultAdmitTop } from "./plan-named-vault/admitTop";
import { PALM_DEPTH as PLAN_NAMED_VAULT_DATA_PALM_DEPTH } from "../terrain/plan-named-vault-data/PALM_DEPTH";
import { FOOT_DEPTH as PLAN_NAMED_VAULT_DATA_FOOT_DEPTH } from "../terrain/plan-named-vault-data/FOOT_DEPTH";
import { SWING_RISE as PLAN_NAMED_VAULT_DATA_SWING_RISE } from "../terrain/plan-named-vault-data/SWING_RISE";
import { SWING_BUFFER as PLAN_NAMED_VAULT_DATA_SWING_BUFFER } from "../terrain/plan-named-vault-data/SWING_BUFFER";
import { PALM_PEEL as PLAN_NAMED_VAULT_DATA_PALM_PEEL } from "../terrain/plan-named-vault-data/PALM_PEEL";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareReach as humanHandPrepareReach } from "../hand-placement/human-hand/prepareReach";
import { ARC as PLAN_NAMED_VAULT_DATA_ARC } from "../terrain/plan-named-vault-data/ARC";
import { EASE as PLAN_NAMED_VAULT_DATA_EASE } from "../terrain/plan-named-vault-data/EASE";
import type { IFrame as IPrepareVaultArmFramesFrame } from "../terrain/prepare-vault-arm-frames/IFrame";

/**
 * Cross a raised fixed top with one palm and the opposite foot bearing on it:
 * the step vault (`stepVaultSupport`) staged on the named surface. The stepping
 * foot passes waypoints above the near and far edges, the top holds the
 * stepping foot level, a posture layer eases the palm onto its point, holds it
 * flat through its window, peels it off after and lifts the free hand clear of
 * the top, and the clearance of the whole displayed body against the prop's
 * shapes is checked (`crossingClearance`).
 * Parameter context: The action's context.
 * Parameter frame: The crossing frame at the entry.
 * Returns: The planner of the vault, exiting standing beyond the far edge, from
 * the top surface and the bearing hand.
 * If the top is out of the hand-and-foot range, a key
 * misses its contact or the body enters the prop.
 */
export function preparePlanNamedVault(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossing.IParams>,
  frame: IHumanFramePrepared,
): (
  ref: IAutoMovieMotionHumanCrossing.ISurface,
  hand: AutoMovieHumanSide,
) => IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const measure: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const surface = crossingSurfacePrepareRead(context, frame);
  const stand = prepareStandPosture(body);
  return (
    ref: IAutoMovieMotionHumanCrossing.ISurface,
    hand: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanActionPlan => {
    const deck: ICrossingSurfaceExtent = surface(ref);

    // The top must start ahead, within a leg length, and stay below the hip by
    // half its height, the range a step vault's stepping foot reaches.
    planNamedVaultAdmitTop(deck, measure.hipHeight, ref.point);
    const yaw: number = context.entry.posture.yaw;
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      context.entry.pose,
    );
    const exit: IAutoMovieMotionHumanPosture = stand(
      frame.point({ x: 0, y: 0, z: deck.far + 1.2 * measure.footLength }),
      yaw,
    );
    function exitToe(side: AutoMovieHumanSide): IAutoMovieVector3 {
      const leg: IAutoMovieHumanLimbGoal = (
        side === "left" ? exit.limbs.leftLeg : exit.limbs.rightLeg
      )!;
      return prepareHumanFootPoint(body, side, "mtp")()({
        ankle: leg.point,
        rotation: leg.rotation!,
      });
    }
    function fixed(
      at: IAutoMovieVector3,
    ): IAutoMovieMotionHumanStepVault.ITarget {
      return {
        kind: "point",
        at,
        frame: "world",
        normal: { x: 0, y: 1, z: 0 },
      };
    }

    // Palm and foot share the top's width about its middle, no wider than
    // the chest, the hand on its own side.
    const half: number = Math.min(
      0.35 * (deck.right - deck.left),
      0.42 * measure.chestBreadth,
    );
    const sign: number = hand === "left" ? 1 : -1;
    const middle: number = (deck.left + deck.right) / 2;
    const palm: IAutoMovieVector3 = frame.point({
      x: middle + sign * half,
      y: deck.height,
      z: deck.near + PLAN_NAMED_VAULT_DATA_PALM_DEPTH * (deck.far - deck.near),
    });
    const opposite: AutoMovieHumanSide = hand === "left" ? "right" : "left";
    const step: IAutoMovieVector3 = frame.point({
      x: middle - sign * half,
      y: deck.height + exitToe(opposite).y,
      z: deck.near + PLAN_NAMED_VAULT_DATA_FOOT_DEPTH * (deck.far - deck.near),
    });
    const palmId: string = ref.point + ":palm";
    const footId: string = ref.point + ":foot";
    function onTop(contact: IAutoMovieMotionHumanSupport.IContact): boolean {
      return (
        contact.target !== undefined &&
        contact.target !== "on" &&
        contact.target.kind === "prop" &&
        contact.target.subject === ref.prop
      );
    }
    function read(
      target: IAutoMovieMotionHumanSupport.IContact["target"],
    ): IAutoMovieVector3 | undefined {
      return target === undefined || target === "on"
        ? undefined
        : target.kind === "point"
          ? target.at
          : target.kind === "prop"
            ? step
            : undefined;
    }
    const lift: number =
      deck.height + PLAN_NAMED_VAULT_DATA_SWING_RISE * measure.footLength;
    const buffer: number = PLAN_NAMED_VAULT_DATA_SWING_BUFFER * measure.footLength;
    const nearest: number = deck.near - buffer;
    const farthest: number = deck.far + buffer;
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const trajectory: ISupportTrajectoryTrajectory = {
      // A stepping foot rises over the near edge and comes down beyond the
      // far edge, its toe joint above the top by SWING_RISE.
      via: (
        previous: IAutoMovieMotionHumanSupport.IContact,
        next: IAutoMovieMotionHumanSupport.IContact,
      ): readonly IAutoMovieVector3[] | undefined => {
        if (!next.part.endsWith("Foot")) return undefined;
        const p0: IAutoMovieVector3 | undefined = read(previous.target);
        const p1: IAutoMovieVector3 | undefined = read(next.target);
        if (p0 === undefined || p1 === undefined) return undefined;
        const from: IAutoMovieVector3 = frame.local(p0);
        const to: IAutoMovieVector3 = frame.local(p1);
        return [
          frame.point({ x: from.x, y: lift, z: Math.max(from.z, nearest) }),
          frame.point({ x: to.x, y: lift, z: Math.min(to.z, farthest) }),
        ];
      },
      level: onTop,
    };
    const supported: IAutoMovieMotionHumanActionPlan = planSupport(
      {
        ...context,
        params: stepVaultSupport({
          hand,
          entry: {
            left: fixed(
              bones[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
            ),
            right: fixed(
              bones[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
            ),
          },
          palm: { kind: "prop", subject: ref.prop, point: palmId },
          step: { kind: "prop", subject: ref.prop, point: footId },
          exit: {
            left: fixed(exitToe("left")),
            right: fixed(exitToe("right")),
          },
        }),
        prepareAim: (target: IAutoMovieMotionTarget) =>
          target.kind === "prop" && target.subject === ref.prop
            ? () => ({
                point: target.point === palmId ? palm : step,
                normal: up,
              })
            : context.prepareAim(target),
      },
      trajectory,
    );
    // The palm already touches the top as it settles before its support
    // window and still touches it while it peels off after, so its published
    // contact spans both.
    const peel: number = PLAN_NAMED_VAULT_DATA_PALM_PEEL / supported.end;
    const bears = prepareBears(hand, ref.prop);
    const layer = prepareVaultLayer(body, frame, yaw, deck, hand, palm, bears);
    // The layer reads the support plan as placed, which its `prepare` places.
    function prepareVault(
      source: IAutoMovieMotionHumanActionPlan,
    ): IAutoMovieMotionHumanActionPlan {
      const contacts: IAutoMovieMotionHumanContactWindow[] =
        source.contacts.map(
          (
            window: IAutoMovieMotionHumanContactWindow,
          ): IAutoMovieMotionHumanContactWindow =>
            bears(window)
              ? {
                  ...window,
                  start: Math.max(0, window.start - peel),
                  end: Math.min(1, window.end + peel),
                }
              : window,
        );
      const { prepare: _prepare, ...prepared } = source;
      return {
        ...prepared,
        contacts,
        ...layer(source),
        base: { kind: "standing" },
      };
    }
    const plan: IAutoMovieMotionHumanActionPlan = {
      ...prepareVault(supported),
      prepare: (): IAutoMovieMotionHumanActionPlan =>
        prepareVault(supported.prepare?.() ?? supported),
    };
    prepareCrossingClearance(context, [ref.prop])(plan);
    return plan;
  };
}

/**
 * Whether a window is the bearing palm's on the named prop.
 */
function prepareBears(
  hand: AutoMovieHumanSide,
  subject: string,
): (window: IAutoMovieMotionHumanContactWindow) => boolean {
  const part: IAutoMovieMotionHumanContactWindow["part"] = `${hand}Hand`;
  return (window: IAutoMovieMotionHumanContactWindow): boolean =>
    window.part === part &&
    window.support.kind === "prop" &&
    window.support.subject === subject;
}

/**
 * The posture layer over the support plan: the bearing palm eased onto its
 * point from the displayed wrist before its window, held flat there through it
 * and peeled off after it, and the free hand lifted clear of the top. Every
 * goal starts from the displayed wrist, so it joins the support plan's arm
 * without a step when its weight reaches zero.
 */
function prepareVaultLayer(
  body: IAutoMovieMotionHumanBody,
  frame: IHumanFramePrepared,
  yaw: number,
  deck: ICrossingSurfaceExtent,
  hand: AutoMovieHumanSide,
  palm: IAutoMovieVector3,
  bears: (window: IAutoMovieMotionHumanContactWindow) => boolean,
): (
  supported: IAutoMovieMotionHumanActionPlan,
) => Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> {
  const forearm: number = body.measure.forearm;
  const palmPoint: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    hand,
    "palm",
    "flat",
  )().point;
  const blend = prepareBlendJoints(HumanHandShape(hand, "flat"));
  const resolve = prepareResolveHumanPosture(body);
  const shoulder: AutoMovieHumanoidBone = `${hand}UpperArm`;
  const shoulderOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    [shoulder],
  );
  const reach = humanHandPrepareReach(body, hand, "palm", "flat");
  const jerk = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const left: boolean = hand === "left";
  const handChannel: "leftHand" | "rightHand" = left ? "leftHand" : "rightHand";
  // The heights a palm arcs over and a free hand is lifted to, and how far
  // from the top a hand is lifted.
  const arcTop: number = deck.height + PLAN_NAMED_VAULT_DATA_ARC * forearm;
  const clear: number = deck.height + 0.65 * forearm;
  const around: number = 0.7 * forearm;
  const lifted: number = 0.16 * forearm;
  return (supported: IAutoMovieMotionHumanActionPlan) => {
    const end: number = supported.end;
    const palmWindows: IAutoMovieMotionHumanContactWindow[] =
      supported.contacts.filter(bears);
    const landing: number =
      palmWindows.length === 0 ? 0 : palmWindows[0]!.start * end;
    const landed: IAutoMovieResolvedBones = shoulderOf(
      resolve(supported.posture(landing)).pose,
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      palm,
      landed[AutoMovieEngineBoneIndex[shoulder]]!.worldPosition,
    );
    const level: IAutoMovieVector3 = { x: toward.x, y: 0, z: toward.z };
    const fingers: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(level) < 0.012
        ? humanFrameForward(yaw)
        : AutoMovieEngineVector3.normalize(level);
    const merged: readonly IPrepareVaultLayerSpan[] = palmWindows
      .map(
        (window): IPrepareVaultLayerSpan => ({
          start: window.start * end,
          end: window.end * end,
        }),
      )
      .sort((a, b): number => a.start - b.start)
      .reduce(
        (
          spans: readonly IPrepareVaultLayerSpan[],
          span: IPrepareVaultLayerSpan,
        ): readonly IPrepareVaultLayerSpan[] => {
          const previous: IPrepareVaultLayerSpan | undefined = spans.at(-1);
          return previous === undefined || previous.end < span.start
            ? [...spans, span]
            : [
                ...spans.slice(0, -1),
                { ...previous, end: Math.max(previous.end, span.end) },
              ];
        },
        [],
      );
    const unended = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      merged.length,
      (index: number): number => merged[index]!.end,
    );
    const leave: number = merged.at(-1)?.end ?? end;
    // A window that reaches the vault's end holds its last instant.
    const held: boolean = merged.length !== 0 && leave >= end;
    const leaving: number = Math.max(1e-9, end - leave);
    const arms: ReturnType<typeof prepareVaultArmFrames> =
      prepareVaultArmFrames(body, supported);
    const goal: IAutoMovieMotionHumanHand.IWrist = reach({
      point: palm,
      normal: { x: 0, y: -1, z: 0 },
      forward: fingers,
    });
    // The palm approaches its point from the vault's start and leaves it
    // until the vault's end: its share of the way is 1 through its window.
    function approachAt(t: number): number {
      return palmWindows.length === 0
        ? 0
        : Math.min(
            1,
            Math.max(0, t < landing ? t / landing : (end - t) / leaving),
          );
    }
    function preparePosture(
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      const read: IAutoMovieMotionHumanActionPlan.Read =
        channels === undefined
          ? supported.posture
          : (supported.preparePosture?.(channels) ?? supported.posture);
      const leftArm: boolean =
        channels === undefined || channels.includes("leftArm");
      const rightArm: boolean =
        channels === undefined || channels.includes("rightArm");
      const fingersAsked: boolean =
        channels === undefined || channels.includes(handChannel);
      const armRead: typeof arms | undefined =
        leftArm || rightArm ? arms : undefined;
      return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        const ease: number = jerk(
          Math.max(
            0,
            Math.min(
              1,
              t / PLAN_NAMED_VAULT_DATA_EASE,
              (end - t) / PLAN_NAMED_VAULT_DATA_EASE,
            ),
          ),
        );
        if (ease === 0 || (!leftArm && !rightArm && !fingersAsked))
          return posture;
        const current: ReturnType<typeof arms> | undefined = armRead?.(t);
        const approach: number = jerk(approachAt(t));
        const palmWeight: number = ease * approach;
        function bearing({
          elbow,
          wrist,
          rotation,
        }: IPrepareVaultArmFramesFrame): IAutoMovieHumanLimbGoal {
          const index: number = unended(t);
          const span: IPrepareVaultLayerSpan | undefined = merged[index];
          const handGap: number = Math.min(
            Math.max(0, (span?.start ?? Infinity) - t),
            t - (merged[index - 1]?.end ?? -Infinity),
          );
          const planted: boolean = span === undefined ? held : span.start <= t;
          // The fingers keep one direction for the whole vault, the shoulder's
          // reach to the palm as the palm lands: a direction taken from the
          // moving forearm reverses as the shoulder passes over the palm and
          // would turn the hand half round.
          const point: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
            wrist,
            goal.point,
          )(palmWeight);
          const lift: number =
            lifted *
            palmWeight *
            jerk(Math.min(1, handGap / PLAN_NAMED_VAULT_DATA_PALM_PEEL));
          // On its way to and from the top the palm arcs over the edge: the arc
          // is zero at the displayed wrist and at contact, so it joins both.
          const arc: number =
            ease * Math.sin(Math.PI * approach) * Math.max(0, arcTop - point.y);
          return {
            point: { ...point, y: point.y + lift + arc },
            rotation: AutoMovieEngineQuaternion.prepareSlerp(
              rotation,
              goal.rotation,
            )(palmWeight),
            bend: elbow,
            ...(planted ? { contact: palmPoint, planted: true } : {}),
          };
        }
        // A free hand over the top is lifted clear of it.
        function free({
          elbow,
          wrist,
          rotation,
        }: IPrepareVaultArmFramesFrame): IAutoMovieHumanLimbGoal | undefined {
          const at: IAutoMovieVector3 = frame.local(wrist);
          const gap: number = Math.max(deck.near - at.z, at.z - deck.far, 0);
          const weight: number = ease * jerk(Math.max(0, 1 - gap / around));
          const raise: number = Math.max(0, clear - at.y) * weight;
          return raise > 0
            ? { point: { ...wrist, y: wrist.y + raise }, bend: elbow, rotation }
            : undefined;
        }
        const leftGoal: IAutoMovieHumanLimbGoal | undefined = !leftArm
          ? undefined
          : left && palmWeight > 0
            ? bearing(current!("left"))
            : free(current!("left"));
        const rightGoal: IAutoMovieHumanLimbGoal | undefined = !rightArm
          ? undefined
          : !left && palmWeight > 0
            ? bearing(current!("right"))
            : free(current!("right"));
        return {
          ...posture,
          limbs: {
            ...posture.limbs,
            ...(leftGoal === undefined ? {} : { leftArm: leftGoal }),
            ...(rightGoal === undefined ? {} : { rightArm: rightGoal }),
          },
          joints:
            palmWeight === 0 || !fingersAsked
              ? posture.joints
              : { ...posture.joints, ...blend(posture, palmWeight) },
        };
      };
    }
    return { posture: preparePosture(), preparePosture };
  };
}

/**
 * Blend the hand's joints toward a shape by a weight.
 */
function prepareBlendJoints(
  shape: ReturnType<typeof HumanHandShape>,
): (
  posture: IAutoMovieMotionHumanPosture,
  weight: number,
) => IAutoMovieMotionHumanPosture["joints"] {
  const targets = (
    Object.keys(shape) as (keyof IAutoMovieMotionHumanPosture["joints"])[]
  ).flatMap((bone) => {
    const angles = shape[bone];
    return angles === undefined ? [] : [{ bone, angles }];
  });
  return (
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, angles } of targets) {
      const from: readonly [number, number, number] =
        posture.joints[bone] ?? ZERO;
      joints[bone] = [
        from[0] + (angles[0] - from[0]) * weight,
        from[1] + (angles[1] - from[1]) * weight,
        from[2] + (angles[2] - from[2]) * weight,
      ];
    }
    return joints;
  };
}

/**
 * The angles of a joint a posture leaves out.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

interface IPrepareVaultLayerSpan {
  start: number;
  end: number;
}
