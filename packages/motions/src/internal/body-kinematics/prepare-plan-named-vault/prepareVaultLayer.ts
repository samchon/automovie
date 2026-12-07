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
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import {
  prepareOffset as humanHandPrepareOffset,
} from "../../hand-placement/human-hand/prepareOffset";
import {
  prepareReach as humanHandPrepareReach,
} from "../../hand-placement/human-hand/prepareReach";
import type {
  IHumanFramePrepared,
} from "../../stair-contact/IHumanFramePrepared";
import type {
  IExtent as ICrossingSurfaceExtent,
} from "../../terrain/crossing-surface/IExtent";
import {
  ARC as PLAN_NAMED_VAULT_DATA_ARC,
} from "../../terrain/plan-named-vault-data/ARC";
import {
  EASE as PLAN_NAMED_VAULT_DATA_EASE,
} from "../../terrain/plan-named-vault-data/EASE";
import {
  PALM_PEEL as PLAN_NAMED_VAULT_DATA_PALM_PEEL,
} from "../../terrain/plan-named-vault-data/PALM_PEEL";
import type {
  IFrame as IPrepareVaultArmFramesFrame,
} from "../../terrain/prepare-vault-arm-frames/IFrame";
import { prepareVaultArmFrames } from "../../terrain/prepareVaultArmFrames";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import type { IPrepareVaultLayerSpan } from "./IPrepareVaultLayerSpan";
import { prepareBlendJoints } from "./prepareBlendJoints";

/**
 * The posture layer over the support plan: the bearing palm eased onto its
 * point from the displayed wrist before its window, held flat there through it
 * and peeled off after it, and the free hand lifted clear of the top. Every
 * goal starts from the displayed wrist, so it joins the support plan's arm
 * without a step when its weight reaches zero.
 */
export function prepareVaultLayer(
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
