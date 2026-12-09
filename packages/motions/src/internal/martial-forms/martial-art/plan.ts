import {
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { humanArmPlannedTogether } from "../../arm-pose-planning/humanArmPlannedTogether";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { humanPlacedArm } from "../../arm-trajectory/humanPlacedArm";
import { prepareHumanFrame } from "../../floor-support/crawl/prepareHumanFrame";
import { humanFootPitch } from "../../foot-support/humanFootPitch";
import { placeHumanLeg } from "../../limb-chain-placement/placeHumanLeg";
import { prepareHumanLegArc } from "../../limb-chain-placement/prepareHumanLegArc";
import { prepareRangeSteppingFoot } from "../../locomotion/prepareRangeSteppingFoot";
import { prepareRangeSteppingFootPitch } from "../../locomotion/prepareRangeSteppingFootPitch";
import { composeMotionHumanAction } from "../../phase-clock/composeMotionHumanAction";
import { motionClock } from "../../phase-clock/motionClock";
import { motionManner } from "../../phase-clock/motionManner";
import { motionMannerTime } from "../../phase-clock/motionMannerTime";
import { prepareLiveHumanLegGoal } from "../../pool-transitions/prepareLiveHumanLegGoal";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "../../posture-curves/IPrepareHumanKnotTrajectoryTrajectory";
import { prepareHumanSampledTrajectory } from "../../posture-curves/sampling/prepareHumanSampledTrajectory";
import { motionClockPhrase } from "../../staged-motion/partner-sequences/motionClockPhrase";
import { humanBaseStill } from "../../stance-preparation/humanBaseStill";
import { HUMAN_TARGET_GRID_DISTANCES } from "../../target-grid/HUMAN_TARGET_GRID_DISTANCES";
import { HUMAN_TARGET_GRID_LATERALS } from "../../target-grid/HUMAN_TARGET_GRID_LATERALS";
import { prepareHumanTargetGridHeight } from "../../target-grid/prepareHumanTargetGridHeight";
import { humanTrunkPoseSway } from "../../trunk-pose/humanTrunkPoseSway";
import { MartialArtStancePhrase } from "../MartialArtStancePhrase";
import { prepareChokuZukiPath } from "../prepareChokuZukiPath";
import { prepareHumanPlacedJoint } from "../prepareHumanPlacedJoint";
import { readMartialArtQuantity } from "../readMartialArtQuantity";
import { TAI_CHI_READY_REACH } from "./TAI_CHI_READY_REACH";

export function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanMartialArt.IParams = context.params;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    body.measure;
  const count: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "count",
    p.count ?? 4,
  );
  const hold: number = p.hold ?? 1;
  AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
  if (
    p.kind === "karateStanceTransfer" ||
    p.kind === "taiChiTransfer" ||
    p.kind === "taekwondoStanceReset" ||
    p.kind === "muayThaiStanceReset" ||
    p.kind === "capoeiraGinga" ||
    p.kind === "sumoShiko" ||
    p.kind === "wingChunStance"
  )
    return MartialArtStancePhrase(
      context,
      p.kind,
      hold,
      motionManner(context, p.manner),
    );

  const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    p.manner,
  );

  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const axes: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame({
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.yaw,
  });
  const forward: IAutoMovieVector3 = axes.direction({
    x: 0,
    y: 0,
    z: 1,
  });
  const leftward: IAutoMovieVector3 = axes.direction({
    x: 1,
    y: 0,
    z: 0,
  });
  const stance: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = {
    left: {
      ankle: context.entry.feet.left.ankle,
      rotation: context.entry.feet.left.rotation,
    },
    right: {
      ankle: context.entry.feet.right.ankle,
      rotation: context.entry.feet.right.rotation,
    },
  };
  // This practitioner's timing and size of the form in this take, each draw
  // reported in the plan's `variations`.
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
  const draw = (key: Parameters<typeof readMartialArtQuantity>[1]): number => {
    const quantity: IAutoMovieMotionHumanVariation.IQuantified =
      readMartialArtQuantity(context, key);
    uses.push(quantity.use);
    return quantity.value;
  };
  // Each quantity is drawn only in the kind that spends it, so the reported
  // `variations` name draws the motion actually used.
  const punch: number = p.kind === "chokuZuki" ? draw("punch") : 0.6;
  const push: number = p.kind === "taiChiPush" ? draw("taiChiPush") : 0.6;
  const step: number = p.kind === "taiChiPush" ? draw("taiChiStep") : 0.6;
  const middle: number =
    p.kind === "chokuZuki" ? count * 2 * punch + punch : hold;
  const clock: IAutoMovieMotionClock = motionMannerTime(
    motionClockPhrase({
      prepare: step,
      attack: p.kind === "taiChiPush" ? push : middle,
      follow: p.kind === "taiChiPush" ? push : 0,
      retract: step,
    }),
    modifiers,
  );
  const into: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  // The span the arms are planned over: the reach to the place, the hold and the return.
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: clock.time("start"),
    ready: clock.time("ready"),
    relax: clock.time("relax"),
    end: clock.time("end"),
  };
  function root(
    offset: (t: number) => IAutoMovieVector3,
  ): IAutoMovieMotionHumanPrimitive {
    return {
      channels: ["root"],
      start: 0,
      end: clock.end,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: AutoMovieEngineVector3.add(posture.root, offset(t)),
      }),
    };
  }
  function prepareLead(
    side: AutoMovieHumanSide,
    by: IAutoMovieVector3,
  ): (t: number) => IAutoMovieMotionHumanFoot.IPlacement {
    const out: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: AutoMovieEngineVector3.add(stance[side].ankle, by),
      rotation: stance[side].rotation,
    };
    const clearance: number = 0.03 * m.stature;
    const move: ReturnType<typeof prepareHumanLegArc> = prepareHumanLegArc(
      stance[side],
      out,
      clearance,
    );
    return (t: number): IAutoMovieMotionHumanFoot.IPlacement => move(into(t));
  }
  function bearing(t: number): boolean {
    const ratio: number = into(t);
    return ratio <= 0 || ratio >= 1;
  }
  function stepped(
    side: AutoMovieHumanSide,
    lead: (t: number) => IAutoMovieMotionHumanFoot.IPlacement,
  ): IAutoMovieMotionHumanPrimitive {
    return placeHumanLeg({
      body,
      side,
      start: 0,
      end: clock.end,
      placement: (
        _: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanFoot.IPlacement => lead(t),
      planted: bearing,
    });
  }
  function rest(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanArmAngles.IAngles {
    return prepareHumanArmAnglesAngles(side)(context.entry.pose);
  }
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  // The right foot stands throughout; the left steps out over the way into
  // the stance and back over the way out of it, and bears between.
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    {
      part: "rightFoot",
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    },
    {
      part: "leftFoot",
      kind: "plant",
      start: clock.time("ready") / clock.end,
      end: clock.time("relax") / clock.end,
      support: { kind: "ground" },
    },
  ];

  if (p.kind === "horseStance" || p.kind === "chokuZuki") {
    const apart: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(stance.left.ankle, stance.right.ankle),
      leftward,
    );
    const out: number = Math.max(
      0,
      2 *
        draw("horseWidth") *
        m.shoulderHalfWidth *
        modifiers.extent -
        apart,
    );
    const sink: number = draw("horseSink") * m.thigh * modifiers.extent;
    primitives.push(
      stepped(
        "left",
        prepareLead("left", AutoMovieEngineVector3.scale(leftward, out)),
      ),
      root((t: number): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(leftward, (out / 2) * into(t)),
          {
            x: 0,
            y: -sink * into(t),
            z: 0,
          },
        ),
      ),
    );
  }
  if (p.kind === "chokuZuki") {
    // Punch i starts at `ready + 2 i punch`, by the right hand first.
    const ready: number = clock.time("ready");
    const len: number = punch * modifiers.tempo;
    function start(i: number): number {
      return ready + 2 * i * punch * modifiers.tempo;
    }
    function prepareExtended(
      side: AutoMovieHumanSide,
    ): (t: number) => number {
      const first: number = side === "right" ? 0 : 1;
      const opening: number = start(first);
      return (t: number): number => {
        if (t < opening) return 0;

        // Each arm's three-unit pulse fits inside its four-unit period.
        // Check the next authored start to preserve the exact phase if
        // floating-point division rounds the estimated cycle down.
        let i: number = first + 2 * Math.floor((t - opening) / (4 * len));
        if (t >= start(i + 2)) i += 2;
        if (i >= count) return 0;
        const a: number = start(i);
        const rise: number = Math.min(1, Math.max(0, (t - a) / len));
        const fall: number = Math.min(1, Math.max(0, (t - a - 2 * len) / len));
        return Math.max(0, rise - fall);
      };
    }
    // The chamber stands outside both the shoulder's line and the flank,
    // the chest's half breadth, by a forearm diameter, at waist height.
    const chamber: IAutoMovieVector3 = {
      x: Math.max(
        m.upperArmRadius + m.forearmRadius,
        m.chestBreadth / 2 + 2 * m.forearmRadius - m.shoulderHalfWidth,
      ),
      y: m.waistHeight - m.shoulderHeight,
      z:
        HUMAN_TARGET_GRID_DISTANCES.close * (m.upperArm + m.forearm) +
        m.forearmRadius / 2,
    };
    const path: IPrepareHumanKnotTrajectoryTrajectory = prepareChokuZukiPath(
      body,
      chamber,
    );
    // The aim's place in the root's frame: the chest's height and an arm's
    // length ahead.
    const aimAhead: IAutoMovieVector3 = {
      x: 0,
      y: prepareHumanTargetGridHeight(body)("chest") * m.stature,
      z: m.upperArm + m.forearm,
    };
    const forwardAxis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    for (const side of ["left", "right"] as const) {
      const outward: number = side === "left" ? 1 : -1;
      const chamberOffset: IAutoMovieVector3 = {
        ...chamber,
        x: outward * chamber.x,
      };
      const extended: (t: number) => number = prepareExtended(side);
      const shoulder: ReturnType<typeof prepareHumanPlacedJoint> =
        prepareHumanPlacedJoint(body, `${side}UpperArm`);
      primitives.push(
        ...humanPlacedArm({
          body,
          side,
          start: 0,
          end: clock.end,
          rest: rest(side),
          weight: into,
          span,
          // The clock is the law's own, lengthened by a slower tempo.
          together: humanArmPlannedTogether(
            context.handover,
            true,
            context.tempo,
          ),
          surface: "fist",
          shape: "fist",
          place: (posture: IAutoMovieMotionHumanPosture, t: number) => {
            const local: ReturnType<typeof prepareHumanFrame> =
              prepareHumanFrame({
                origin: shoulder(posture),
                yaw: posture.yaw,
              });
            const aim: IAutoMovieVector3 = local.point(aimAhead, {
              x: posture.root.x,
              y: 0,
              z: posture.root.z,
            });

            // The fist's ratios of the way from chamber to aim, inward and
            // ahead, on the punch's prepared path (`prepareChokuZukiPath`).
            const from: IAutoMovieVector3 = chamberOffset;
            const to: IAutoMovieVector3 = local.local(aim);
            const ratio: readonly number[] = path.position(extended(t));
            return {
              point: local.point({
                x: from.x + (to.x - from.x) * ratio[0]!,
                y: from.y + (to.y - from.y) * ratio[1]!,
                z: from.z + (to.z - from.z) * ratio[1]!,
              }),
              facing: local.direction(forwardAxis),
            };
          },
          bend: "tucked",
        }),
      );
    }
  }
  if (p.kind === "taiChiPush") {
    const stride: number =
      draw("taiChiStride") * m.stature * modifiers.extent;
    const arm: number = m.upperArm + m.forearm;
    const near: number = TAI_CHI_READY_REACH * arm;
    const far: number = HUMAN_TARGET_GRID_DISTANCES.far * arm;
    const inside: number =
      (1 - HUMAN_TARGET_GRID_LATERALS.inside) * m.shoulderHalfWidth;
    const below: number = m.chestHeight - m.shoulderHeight;
    const shift: (t: number) => number = clock.envelope(
      ["strokeStart", "stroke"],
      ["stroke", "strokeEnd"],
    );
    const arc: (t: number) => IAutoMovieMotionHumanFoot.IPlacement =
      prepareLead("left", AutoMovieEngineVector3.scale(forward, stride));
    const across: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
      AutoMovieEngineVector3.prepareLerp(
        stance.left.ankle,
        arc(span.ready).ankle,
      );
    // Clear the floor before moving across it and arrive over the plant
    // before lowering. Each end takes the first or last quarter of the arc.
    const entryLift: number = (span.ready - span.start) / 4;
    const returnLift: number = (span.end - span.relax) / 4;
    const travelKeys: readonly IAutoMovieMotionClockInstant[] = [
      { name: "stepLifted", time: span.start + entryLift },
      { name: "stepAbovePlant", time: span.ready - entryLift },
      { name: "returnLifted", time: span.relax + returnLift },
      { name: "returnAbovePlant", time: span.end - returnLift },
    ];
    const travel: (t: number) => number = motionClock(clock.end, travelKeys).envelope(
      ["stepLifted", "stepAbovePlant"],
      ["returnLifted", "returnAbovePlant"],
    );
    const advance = (t: number): IAutoMovieMotionHumanFoot.IPlacement => {
      const raised: IAutoMovieMotionHumanFoot.IPlacement = arc(t);
      return {
        ...raised,
        ankle: { ...across(travel(t)), y: raised.ankle.y },
      };
    };
    const stepper: IAutoMovieMotionHumanPrimitive = stepped("left", advance);
    const flat: number = humanFootPitch(stance.left.rotation);
    const pitchOf: ReturnType<typeof prepareRangeSteppingFootPitch> =
      prepareRangeSteppingFootPitch(body, "left");
    const range: ReturnType<typeof prepareRangeSteppingFoot> =
      prepareRangeSteppingFoot(body, "left");
    const planted: ReturnType<ReturnType<typeof prepareLiveHumanLegGoal>> =
      prepareLiveHumanLegGoal(body, "right")(entry, stance.right, true);
    const leadGoal: ReturnType<typeof prepareLiveHumanLegGoal> =
      prepareLiveHumanLegGoal(body, "left");
    // The hips travel between the feet and sink until each bearing leg
    // reaches its foot: the bow stance's depth follows from the stride.
    primitives.push(
      humanTrunkPoseSway({
        body,
        start: 0,
        end: clock.end,
        angles: (): IAutoMovieMotionHumanLean.IAngles => ({
          pitch: 0,
          roll: 0,
        }),
        shift: (t: number): IAutoMovieVector3 => ({
          x: 0,
          y: 0,
          z: stride * (0.5 * into(t) + 0.1 * shift(t)),
        }),
        legs: (t: number) => ({
          leftLeg: leadGoal(entry, advance(t), bearing(t)),
          rightLeg: planted,
        }),
      }),
      {
        ...stepper,
        prepare: (
          before: IAutoMovieMotionHumanPrimitive.Reader,
        ): IAutoMovieMotionHumanPrimitive => {
          // Fit the free ankle on the lowered pelvis at prepared keys.
          // At each plant the stepper writes the original foot placement.
          const pitch: (t: number) => number[] =
            prepareHumanSampledTrajectory({
              start: span.start,
              end: span.end,
              breaks: [span.ready, span.relax],
              marks: travelKeys.map(({ time }): number => time),
              sample: (t: number): number[] => [
                bearing(t) ? flat : pitchOf(stepper.write(before(t), t)),
              ],
              tolerance: {
                kind: "absolute",
                absolute: AutoMovieEngineRomTolerance,
              },
              step: HUMAN_ARM_TRAJECTORY_STEP,
            });
          return {
            ...stepper,
            write: (
              posture: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanPosture => {
              const placed: IAutoMovieMotionHumanPosture = stepper.write(
                posture,
                t,
              );
              return bearing(t)
                ? placed
                : range(placed, undefined, pitch(t)[0]!);
            },
          };
        },
      },
    );
    const open: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const upward: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    // As in the linked Tai Chi transfer, the ready palms stand forward of
    // the chest. Starting each one on its shoulder's line gives its thumb
    // room on the way in and back as the palms draw inward through the push.
    const ready: IAutoMovieVector3 = { x: 0, y: below, z: near };
    for (const side of ["left", "right"] as const) {
      const lateral: number = side === "left" ? -inside : inside;
      const shoulder: ReturnType<typeof prepareHumanPlacedJoint> =
        prepareHumanPlacedJoint(body, `${side}UpperArm`);
      const palm: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
        AutoMovieEngineVector3.prepareLerp(ready, {
          x: lateral,
          y: below,
          z: far,
        });
      primitives.push(
        ...humanPlacedArm({
          body,
          side,
          start: 0,
          end: clock.end,
          rest: rest(side),
          weight: into,
          span,
          together: humanArmPlannedTogether(
            context.handover,
            true,
            context.tempo,
          ),
          place: (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => {
            const frame: ReturnType<typeof prepareHumanFrame> =
              prepareHumanFrame({
                origin: shoulder(posture),
                yaw: posture.yaw,
              });
            return {
              point: frame.point(palm(shift(t))),
              facing: frame.direction(open),
              forward: upward,
            };
          },
          bend: "front",
        }),
      );
    }
  }
  return {
    ...composeMotionHumanAction({
      base: humanBaseStill(clock.end, entry, contacts),
      clock,
      primitives,
    }),
    variations: uses,
  };
}
