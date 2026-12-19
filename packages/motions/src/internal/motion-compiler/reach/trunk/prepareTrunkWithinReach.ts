import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionInfluence,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../../action-preparation/prepareHumanPart";
import { defaultsNumber } from "../../../defaults/defaultsNumber";
import { prepareReadHumanStanceObservation } from "../../../foot-support/prepareReadHumanStanceObservation";
import { prepareTrunkHeadHangingArms } from "../../../head-placement/prepareTrunkHeadHangingArms";
import { readHumanHeadTargetTolerance } from "../../../head-placement/readHumanHeadTargetTolerance";
import { rightHumanHeadPlacement } from "../../../head-placement/rightHumanHeadPlacement";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../../partner-contact/withContactWarnings";
import type { IHumanChangeKey } from "../../../prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../../../prepared-tracks/prepareHumanChange";
import { prepareHumanReachTrajectoryArmResult } from "../../../reach-placement/prepareHumanReachTrajectoryArmResult";
import { readHumanLimits } from "../../../reach-range/readHumanLimits";
import type { IInfluenceKeyTime } from "../../../trunk-authoring/IInfluenceKeyTime";
import { influenceArcKeyTimes } from "../../../trunk-authoring/influenceArcKeyTimes";
import { influenceKeyTimes } from "../../../trunk-authoring/influenceKeyTimes";
import { HUMAN_TRUNK_BACK_HINGE } from "../../../trunk-clearance/HUMAN_TRUNK_BACK_HINGE";
import type { IHumanTrunkWithinHinge } from "../../../trunk-clearance/IHumanTrunkWithinHinge";
import type { IHumanTrunkWithinHingeKey } from "../../../trunk-clearance/IHumanTrunkWithinHingeKey";
import type { IHumanTrunkWithinWristGoal } from "../../../trunk-clearance/IHumanTrunkWithinWristGoal";
import { clampClosestTrunkHinge } from "../../../trunk-clearance/clampClosestTrunkHinge";
import { isHumanTrunkHingeEffector } from "../../../trunk-clearance/isHumanTrunkHingeEffector";
import { prepareHumanTrunkHeldLeanAmount } from "../../../trunk-clearance/prepareHumanTrunkHeldLeanAmount";
import { prepareHumanTrunkWithinHinge } from "../../../trunk-clearance/prepareHumanTrunkWithinHinge";
import { prepareHumanTrunkWithinTuck } from "../../../trunk-clearance/prepareHumanTrunkWithinTuck";
import { readHumanTrunkLeanKey } from "../../../trunk-clearance/readHumanTrunkLeanKey";
import { readHumanTrunkWithinArmReach } from "../../../trunk-clearance/readHumanTrunkWithinArmReach";
import type { IHumanTrunkPoseWrist } from "../../../trunk-pose/IHumanTrunkPoseWrist";
import type { IInterval } from "../../../trunk-pose/IInterval";
import { prepareHumanTrunkPoseAxis } from "../../../trunk-pose/prepareHumanTrunkPoseAxis";
import { prepareHumanTrunkPoseHingeRanges } from "../../../trunk-pose/prepareHumanTrunkPoseHingeRanges";
import { prepareHumanTrunkPoseLean } from "../../../trunk-pose/prepareHumanTrunkPoseLean";

/**
 * Leans the trunk by the least forward hinge about the hip joints that keeps
 * every goal of an act within reach.
 *
 * Spine/hip hinge distribution with joint limits follows
 * `guillaumeblanc/ozz-animation` commit
 * `744eb9d99f606eda849acb0b1204f7a3dc20bca1`
 * (`src/animation/runtime/ik_aim_job.cc`, `IKAimJob`;
 * `samples/look_at/sample_look_at.cc`).
 *
 * @returns The prepared part or `parameter` on
 *   `leans[i].goal.effector` for an effector other than a hand, a head point
 *   or a held prop (fix: name one of these goals, or state the lean with
 *   `toward` and `angle`); `reach` on `leans[i].goal.target` when no hinge
 *   within the hips' remaining flexion (and the hinges the earlier goals
 *   admit) reaches the goal, with `value` 0 and `feasible` the range up to
 *   the largest offset, metres along the goal's `approach` (the line from the
 *   carried shoulder or head point toward the goal when absent), at which the
 *   goal would be reached at that second: negative when it must come nearer
 *   (fix: move the goal by that offset, or step or kneel closer first).
 */
export function prepareTrunkWithinReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.IWithin,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  if (props.leans.length === 0)
    return { success: true, value: prepareHumanPart({}) };
  for (const [i, lean] of props.leans.entries()) {
    const type: IAutoMovieMotionHumanEffector["type"] =
      lean.goal.effector.type;
    if (type !== "hand" && type !== "held" && !isHumanTrunkHingeEffector(type))
      return refuseHumanMotion({
        kind: "parameter",
        axis: `leans[${i}].goal.effector`,
        value: type,
        feasible: {
          kind: "alternatives",
          values: ["hand", "head", "held", "back", "chest"],
        },
        reason: `a hinge cannot carry the ${type} effector onto a goal`,
        fix: "name a hand, held prop, head, chest or back",
      }, context.offset + lean.time);
  }
  const influence: IAutoMovieMotionInfluence = {
    start: Math.min(
      ...props.leans.map(
        (lean: IAutoMovieMotionHumanTrunk.IWithinLean): number => lean.start,
      ),
    ),
    end: Math.max(
      ...props.leans.map(
        (lean: IAutoMovieMotionHumanTrunk.IWithinLean): number => lean.end,
      ),
    ),
    rise: 0,
    fall: 0,
    peak: 1,
  };
  const least: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.leans.some(
      (lean: IAutoMovieMotionHumanTrunk.IWithinLean): boolean =>
        !isHumanTrunkHingeEffector(lean.goal.effector.type) && lean.goal.margin === undefined,
    )
      ? defaultsNumber(context, { key: "reach.margin" })
      : undefined;
  const contact: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.leans.some(
      (lean: IAutoMovieMotionHumanTrunk.IWithinLean): boolean =>
        isHumanTrunkHingeEffector(lean.goal.effector.type) &&
        lean.goal.tolerance?.position === undefined,
    )
      ? defaultsNumber(context, { key: "contact.point" })
      : undefined;
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [
    ...(least === undefined ? [] : [least.use]),
    ...(contact === undefined ? [] : [contact.use]),
  ];
  const warnings: IAutoMovieMotionError[] = [];
  const wrists: IHumanTrunkWithinWristGoal[] = [];
  for (const lean of props.leans) {
    const effector: IAutoMovieMotionHumanEffector = lean.goal.effector;
    const tolerance = isHumanTrunkHingeEffector(effector.type)
      ? readHumanHeadTargetTolerance(context, lean.goal, contact?.value ?? 0)
      : undefined;
    if (tolerance?.success === false) return withContactWarnings(tolerance, { warnings });
    warnings.push(...(tolerance?.warnings ?? []));
    const reach: number = tolerance?.value ?? readHumanTrunkWithinArmReach(
            context,
            lean.goal.margin ?? { type: "bend", least: least?.value ?? 0 },
          );
    if (effector.type !== "held") {
      wrists.push({ lean, reach });
      continue;
    }
    const side: AutoMovieHumanSide =
      lean.side ??
      (context.entry.holds.left === effector.prop ? "left" : "right");
    const arm: ReturnType<typeof prepareHumanReachTrajectoryArmResult> =
      prepareHumanReachTrajectoryArmResult(context, {
        side,
        goal: { ...lean.goal, delay: 0 },
        shape: "relaxed",
        opening: lean.time,
        contact: lean.time,
        back: 0,
        uses,
        variations: [],
      });
    if (!arm.success) return withContactWarnings(arm, { warnings });
    if (arm.warnings !== undefined) warnings.push(...arm.warnings);
    wrists.push({ lean, reach, held: { side, read: arm.value } });
  }
  const before: ReturnType<typeof prepareReadHumanStanceObservation> =
    prepareReadHumanStanceObservation(context);
  const hinges: readonly IHumanTrunkWithinHinge[] = wrists.map(
    (goal: IHumanTrunkWithinWristGoal): IHumanTrunkWithinHinge =>
      prepareHumanTrunkWithinHinge(context, goal),
  );
  const shared: ReturnType<typeof prepareHumanTrunkPoseHingeRanges> =
    prepareHumanTrunkPoseHingeRanges(
      context.body,
      hinges.map(
        (hinge: IHumanTrunkWithinHinge): AutoMovieHumanSide | null => hinge.arm,
      ),
      context.subject,
      (i: number): string => `leans[${i}].goal.target`,
      props.leans.some(
        (lean: IAutoMovieMotionHumanTrunk.IWithinLean): boolean => lean.goal.effector.type === "back",
      )
        ? HUMAN_TRUNK_BACK_HINGE
        : 0,
    );
  const weights: readonly ((t: number) => number)[] = props.leans.map(
    prepareHumanTrunkHeldLeanAmount,
  );
  const surfaceGoals: readonly number[] = props.leans.flatMap(
    (lean: IAutoMovieMotionHumanTrunk.IWithinLean, index: number): number[] =>
      lean.goal.effector.type === "back" || lean.goal.effector.type === "chest"
        ? [index]
        : [],
  );
  const headGoals: readonly number[] = props.leans.flatMap(
    (lean: IAutoMovieMotionHumanTrunk.IWithinLean, index: number): number[] =>
      lean.goal.effector.type === "head" ? [index] : [],
  );
  const headLimits: IAutoMovieMotionHumanLimits["joints"] | undefined =
    surfaceGoals.length === 0 && headGoals.length === 0
      ? undefined
      : readHumanLimits(context).joints;
  const tuck: ReturnType<typeof prepareHumanTrunkWithinTuck> | undefined =
    headGoals.length === 0
      ? undefined
      : prepareHumanTrunkWithinTuck(context.body, headLimits!);
  const keys: readonly IInfluenceKeyTime[] = props.leans
    .flatMap((
      lean: IAutoMovieMotionHumanTrunk.IWithinLean,
    ): IInfluenceKeyTime[] =>
      influenceKeyTimes(
        {
          start: lean.start,
          end: lean.end,
          rise: lean.time - lean.start,
          fall: lean.end - readHumanTrunkLeanKey(lean),
          peak: 1,
        },
        readHumanTrunkLeanKey(lean) > lean.time,
      ).filter((key: IInfluenceKeyTime): boolean =>
        key.type === "pass" && key.time > lean.time && key.time < readHumanTrunkLeanKey(lean),
      ).concat(
        [lean.start, lean.time, readHumanTrunkLeanKey(lean), lean.holdEnd ?? lean.end, lean.end].map(
          (time: number): IInfluenceKeyTime => ({ type: "stop", time }),
        ),
      ),
    )
    .sort(
      (a: IInfluenceKeyTime, b: IInfluenceKeyTime): number =>
        a.time - b.time || Number(b.type === "stop") - Number(a.type === "stop"),
    )
    .filter(
      (
        key: IInfluenceKeyTime,
        i: number,
        all: readonly IInfluenceKeyTime[],
      ): boolean => i === 0 || key.time > all[i - 1]!.time,
    );
  const leaning: ReturnType<typeof prepareHumanTrunkPoseLean> =
    prepareHumanTrunkPoseLean(context.body);
  function holds(
    lean: IAutoMovieMotionHumanTrunk.IWithinLean,
    time: number,
  ): boolean {
    return time >= lean.time && time <= (lean.holdEnd ?? lean.end);
  }
  function fit(
    key: IInfluenceKeyTime,
  ): IAutoMovieResult<IHumanTrunkWithinHingeKey, IAutoMovieMotionError, null> {
    const readers: (((
      posture: IAutoMovieMotionHumanPosture,
    ) => IHumanTrunkPoseWrist) | undefined)[] = [];
    for (const { lean, wrist } of hinges) {
      if (!holds(lean, key.time)) {
        readers.push(undefined);
        continue;
      }
      const goal: ReturnType<typeof wrist> = wrist(
        Math.min(key.time, readHumanTrunkLeanKey(lean)),
      );
      if (!goal.success) return goal;
      if (goal.warnings !== undefined) warnings.push(...goal.warnings);
      readers.push(goal.value);
    }
    const observed: ReturnType<typeof before> = before(key.time);
    if (!observed.success) return observed;
    warnings.push(...(observed.warnings ?? []));
    const beneath: IAutoMovieMotionHumanPosture = observed.value;
    const carried: IAutoMovieMotionHumanPosture = headGoals.reduce(
      (
        posture: IAutoMovieMotionHumanPosture,
        i: number,
      ): IAutoMovieMotionHumanPosture => {
        const wrist: typeof readers[number] = readers[i];
        if (wrist === undefined) return posture;
        const read: IHumanTrunkPoseWrist = wrist(posture);
        return tuck!(
          posture,
          (tucked: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
            wrist(tucked).from!,
          read.point,
          read.reach ?? 0,
        );
      },
      beneath,
    );
    const held: readonly (IHumanTrunkPoseWrist | undefined)[] = readers.map(
      (wrist: typeof readers[number]): IHumanTrunkPoseWrist | undefined =>
        wrist?.(carried),
    );
    const ranges: ReturnType<ReturnType<typeof shared>> = shared(carried)(
      held,
      context.offset + key.time,
    );
    if (!ranges.success) return ranges;
    const [low, high]: IInterval = ranges.value.reduce(
      (nearest: IInterval, next: IInterval): IInterval =>
        Math.abs(clampClosestTrunkHinge(next)) < Math.abs(clampClosestTrunkHinge(nearest))
          ? next
          : nearest,
    );
    return { success: true, value: { key, beneath, carried, held, low, high } };
  }
  const stops: Map<number, IHumanTrunkWithinHingeKey> = new Map();
  for (const key of keys) {
    const result: ReturnType<typeof fit> = fit(key);
    if (!result.success) return withContactWarnings(result, { warnings });
    stops.set(key.time, result.value);
  }
  const anchors: ReadonlyMap<number, number> = new Map(
    [...stops.values()].map(
      ({ key, low, high }: IHumanTrunkWithinHingeKey): [number, number] => [
        key.time,
        clampClosestTrunkHinge([low, high]),
      ],
    ),
  );
  const opening: IAutoMovieMotionHumanPosture = stops.get(
    keys[0]!.time,
  )!.beneath;
  const radius: number = AutoMovieCoreVector3.distance(
    opening.root,
    prepareHumanTrunkPoseAxis(context.body)(opening).point,
  );
  const arcKeys: readonly IInfluenceKeyTime[] = props.leans.reduce(
    (
      times: readonly IInfluenceKeyTime[],
      lean: IAutoMovieMotionHumanTrunk.IWithinLean,
    ): readonly IInfluenceKeyTime[] =>
      influenceArcKeyTimes(
        times,
        {
          start: lean.start,
          end: lean.end,
          rise: lean.time - lean.start,
          fall: lean.end - (lean.holdEnd ?? lean.end),
          peak: 1,
        },
        Math.max(
          Math.abs(anchors.get(lean.time)!),
          Math.abs(anchors.get(lean.holdEnd ?? lean.end)!),
        ),
        radius,
      ),
    keys,
  );
  const fitted: IHumanTrunkWithinHingeKey[] = [];
  for (const key of arcKeys) {
    const known: IHumanTrunkWithinHingeKey | undefined = stops.get(key.time);
    if (known !== undefined) {
      fitted.push(known);
      continue;
    }
    const result: ReturnType<typeof fit> = fit(key);
    if (!result.success) return withContactWarnings(result, { warnings });
    fitted.push(result.value);
  }
  // An arm no goal of the lean moves hangs as it did before the trunk leaned,
  // cleared of the body, as it does under an authored lean.
  const hang: ReturnType<typeof prepareTrunkHeadHangingArms> =
    prepareTrunkHeadHangingArms(
      context,
      props.leans.flatMap(
        (lean: IAutoMovieMotionHumanTrunk.IWithinLean): AutoMovieHumanSide[] => {
          const side: AutoMovieHumanSide | undefined =
            lean.goal.effector.type === "hand"
              ? lean.goal.effector.side
              : lean.side;
          return side === undefined ? [] : [side];
        },
      ),
    );
  const changes: readonly IHumanChangeKey[] = fitted.map(
    (
      { key, beneath, carried, held, low, high }: IHumanTrunkWithinHingeKey,
    ): IHumanChangeKey => {
      let pitch: number = clampClosestTrunkHinge([low, high]);
      for (const [i, lean] of props.leans.entries()) {
        if (held[i] !== undefined) continue;
        const weight: number = weights[i]!(key.time);
        if (weight === 0) continue;
        const anchor: number =
          key.time < lean.time ? lean.time : (lean.holdEnd ?? lean.end);
        const approach: number = weight * anchors.get(anchor)!;
        if (Math.abs(approach) > Math.abs(pitch)) pitch = approach;
      }
      const accepted: number = Math.min(high, Math.max(low, pitch));
      const changed: IAutoMovieMotionHumanPosture =
        accepted === 0 ? carried : hang(beneath, leaning(carried, accepted));
      return {
        ...key,
        beneath,
        changed:
          headLimits !== undefined && accepted !== 0 &&
          surfaceGoals.some((i: number): boolean =>
            held[i] !== undefined || weights[i]!(key.time) > 0,
          )
            ? rightHumanHeadPlacement(changed, -accepted, headLimits)
            : changed,
      };
    },
  );
  if (
    changes.every(
      ({ beneath, changed }: IHumanChangeKey): boolean => changed === beneath,
    )
  )
    return withContactWarnings({ success: true, value: prepareHumanPart({ defaults: uses }) }, { warnings });
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: prepareHumanChange(
      context,
      changes,
      influence.start,
      influence.end,
    ),
    defaults: uses,
  });
  return withContactWarnings({ success: true, value }, { warnings });
}
