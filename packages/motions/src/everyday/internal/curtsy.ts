import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCurtsy,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRoot,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { composeMotionHumanAction } from "../../internal/phase-clock/composeMotionHumanAction";
import { humanBaseStill } from "../../internal/stance-preparation/humanBaseStill";
import { humanLegPlant } from "../../internal/leg-placement/humanLegPlant";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { placeHumanLeg } from "../../internal/limb-chain-placement/placeHumanLeg";
import { placeHumanRoot } from "../../internal/body-placement/placeHumanRoot";
import { prepareHumanLegArc } from "../../internal/limb-chain-placement/prepareHumanLegArc";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../internal/pool-transitions/prepareLiveHumanLegGoal";
import { travelHumanRoot } from "../../internal/pose-warp/travelHumanRoot";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_SOCKETS } from "../../internal/foot-support/HUMAN_FOOT_SOCKETS";
import { HumanFootOutline } from "../../internal/foot-support/HumanFootOutline";
import { humanFrameForward } from "../../internal/floor-support/crawl/humanFrameForward";
import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";
import { prepareHumanFootSole } from "../../internal/foot-support/prepareHumanFootSole";
import { prepareHumanFrameLocal } from "../../internal/reference-frames/prepareHumanFrameLocal";
import { prepareLowerHumanPosture } from "../../internal/body-kinematics/prepareLowerHumanPosture";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { CurtsyData } from "./CurtsyData";
import { curtsyCross } from "./curtsyCross";

/*
 * A small ceremonial curtsy. The Royal Household describes a small curtsy as a
 * traditional optional greeting
 * (https://www.royal.uk/encyclopedia/greeting-the-king-and-queen). Canadian
 * Heritage describes placing the right foot behind the left heel and bending
 * the knees slightly
 * (https://www.canada.ca/en/canadian-heritage/services/meeting-royal-family.html).
 * Melinda Coy's 2019 Practical Etiquette guide for Dickens Fair performers
 * teaches a rear step and a flat-footed dip
 * (https://static1.squarespace.com/static/5bae69697fdcb819deb44456/t/68e2f5d69da9b523c4d22f95/1759704534424/Practical%2BEtiquette.pdf).
 * The performer transfers onto one leg, sets the other foot across and behind
 * it, dips with both feet grounded, rises, then uncrosses and restores the
 * entry stance. The depth, phase durations and step margins are provisional
 * staging choices.
 *
 * This floor variant uses flat feet in the dip. The heel and toes stay on the
 * floor in each plant. The law refuses a body or stance whose solved feet fail
 * the plant, clearance or reach checks at the key poses and the intervening
 * witnesses. The arms, hands and head are available for layers.
 *
 * Register with AutoMovieMotionHumanChain.extend({ curtsy }) and AutoMovieMotionHumanPerformance's laws.
 * Enter from standing and cut into another action only after recovery.
 */
export const curtsy: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCurtsy> =
  {
    name: "curtsy",
    accepts: {
      stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    interrupts: {
      any: [
        {
          window: { start: "returned", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
    yields: ["head", "leftArm", "rightArm", "leftHand", "rightHand"],
    plan,
  };

/*
 * Plan a single curtsy and reject key poses that fail the displayed foot fit.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCurtsy>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params } = context;
  const depth: number = AutoMovieMotionHumanRefusal.Bound.within(
    "depth",
    params.depth ?? 0.045,
    0,
    0.08,
    "hip heights",
    "minimum",
  );
  const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    params.duration ?? 1.8 * Math.sqrt(body.measure.hipHeight / 0.93),
    0,
    "s",
  );
  const rear: AutoMovieHumanSide = params.side ?? "right";
  const lead: AutoMovieHumanSide = rear === "right" ? "left" : "right";
  const front: IAutoMovieMotionHumanFoot.IPlacement = entry.feet[lead];
  const rearEntry: IAutoMovieMotionHumanFoot.IPlacement = entry.feet[rear];
  const frame: IAutoMovieMotionHumanFrame = {
    origin: entry.posture.root,
    yaw: entry.posture.yaw,
  };
  const local: ReturnType<typeof prepareHumanFrameLocal> =
    prepareHumanFrameLocal(frame);
  const frontLocal: IAutoMovieVector3 = local(front.ankle);
  const rearLocal: IAutoMovieVector3 = local(rearEntry.ankle);
  const frontSole: IAutoMovieVector3[] = prepareHumanFootSole(
    body,
    lead,
  )(front);
  const rearSole: IAutoMovieVector3[] = prepareHumanFootSole(
    body,
    rear,
  )(rearEntry);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const entryBones: IAutoMovieResolvedBones = posed(entry.pose);
  const leadSockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, lead);
  const rearSockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, rear);
  const leadPoints: ReturnType<typeof prepareSolePoints> = prepareSolePoints(
    body,
    lead,
  );
  const rearPoints: ReturnType<typeof prepareSolePoints> = prepareSolePoints(
    body,
    rear,
  );
  const entryLead: IAutoMovieVector3[] = leadPoints(entryBones);
  const entryRear: IAutoMovieVector3[] = rearPoints(entryBones);
  const sockets: IAutoMovieMotionHumanFoot.ISocket[] = [
    ...leadSockets(entryBones),
    ...rearSockets(entryBones),
  ];
  const floor: number = Math.min(
    ...sockets.map(
      (socket: IAutoMovieMotionHumanFoot.ISocket): number => socket.point.y,
    ),
  );
  const fitsLead: ReturnType<typeof prepareFitsFoot> = prepareFitsFoot(
    entryLead,
    floor,
  );
  const fitsRear: ReturnType<typeof prepareFitsFoot> = prepareFitsFoot(
    entryRear,
    floor,
  );
  const leadSign: number = lead === "left" ? 1 : -1;

  if (
    entry.base.kind !== "standing" ||
    (frontLocal.x - rearLocal.x) * leadSign <= 0 ||
    !([lead, rear] as const).every(
      (side: AutoMovieHumanSide): boolean =>
        entry.feet[side].planted &&
        HumanSupportFrame.contact(context, `${side}Foot`).kind === "ground",
    ) ||
    sockets.some(
      (socket: IAutoMovieMotionHumanFoot.ISocket): boolean =>
        socket.point.y - floor > CurtsyData.FIT,
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entry.base.kind,
      feasible: {
        kind: "alternatives",
        values: ["uncrossed flat-foot stance"],
      },
      reason: "a curtsy starts with uncrossed feet flat on the ground",
      fix: "establish a flat-foot standing stance before the curtsy",
    });

  // Put the rear toe behind the lead heel with room for the crossing arc.
  const frontZ: number[] = frontSole.map(
    (point: IAutoMovieVector3): number => local(point).z,
  );
  const rearZ: number[] = rearSole.map(
    (point: IAutoMovieVector3): number => local(point).z,
  );
  // The crossed rear foot, and the pelvis shifted to the lead foot before the
  // other foot lifts (`curtsyCross`).
  const cross: curtsyCross.ICross = curtsyCross(
    frame,
    { front: frontLocal, rear: rearLocal },
    { front: frontZ, rear: rearZ },
    lead,
    rearEntry.rotation,
  );
  const length: number = cross.length;
  const crossed: IAutoMovieMotionHumanFoot.IPlacement = cross.crossed;
  const transfer: IAutoMovieVector3 = cross.transfer;
  const approach: IAutoMovieVector3 = cross.approach;

  // Fit the shifted standing height separately from the landing height so
  // the pelvis lowers for the rear footprint only once the foot leaves.
  const leadGoal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    lead,
  );
  const rearGoal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    rear,
  );
  const lowerOnto: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  function reach(
    offset: IAutoMovieVector3,
    trailing: IAutoMovieMotionHumanFoot.IPlacement,
  ): number {
    const carried: IAutoMovieMotionHumanPosture = placeHumanRoot(
      entry.posture,
      { point: offset, yaw: 0 },
    );
    const ready: IAutoMovieMotionHumanPosture = lowerOnto({
      ...carried,
      limbs: {
        ...carried.limbs,
        [`${lead}Leg`]: leadGoal(carried, front, true),
        [`${rear}Leg`]: rearGoal(carried, trailing, true),
      },
    });
    return ready.root.y - carried.root.y;
  }
  const transferDrop: number = reach(transfer, rearEntry);
  const landingDrop: number = reach(approach, crossed);

  const clock: IAutoMovieMotionClock = motionClock(duration, [
    { name: "stepOff", time: 0.18 * duration },
    { name: "crossed", time: 0.35 * duration },
    { name: "dip", time: 0.5 * duration },
    { name: "uncrossOff", time: 0.65 * duration },
    { name: "uncrossed", time: 0.82 * duration },
    { name: "returned", time: duration },
  ]);
  const phases = [
    "start",
    "stepOff",
    "crossed",
    "dip",
    "uncrossOff",
    "uncrossed",
    "returned",
  ] as const;
  if (
    !phases.slice(1).every((end, index): boolean => {
      const start = phases[index]!;
      const a: number = context.offset + clock.time(start);
      const b: number = context.offset + clock.time(end);
      const middle: number = a + (b - a) / 2;
      const ratio: number = clock.ratio(start, end)(middle - context.offset);
      return a < middle && middle < b && 0 < ratio && ratio < 1;
    })
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: duration,
      reason: "the crossing, dip and recovery need distinct clock phases",
      fix: "give the curtsy a longer duration",
    });

  // The return retraces the outward swing. A rearward bow keeps the path
  // farther behind the supporting foot during the lateral crossover.
  const forward: IAutoMovieVector3 = humanFrameForward(frame.yaw);
  const stepping: (t: number) => number = clock.envelope(
    ["stepOff", "crossed"],
    ["uncrossOff", "uncrossed"],
  );
  const stepOff: number = clock.time("stepOff");
  const crossedAt: number = clock.time("crossed");
  const uncrossOff: number = clock.time("uncrossOff");
  const uncrossedAt: number = clock.time("uncrossed");
  function traveling(t: number): boolean {
    return (
      (stepOff < t && t < crossedAt) || (uncrossOff < t && t < uncrossedAt)
    );
  }
  const swingArc: ReturnType<typeof prepareHumanLegArc> = prepareHumanLegArc(
    rearEntry,
    crossed,
    0.2 * length,
  );
  function rearAt(t: number): IAutoMovieMotionHumanFoot.IPlacement {
    const ratio: number = stepping(t);
    const arc: IAutoMovieMotionHumanFoot.IPlacement = swingArc(ratio);
    return {
      ...arc,
      ankle: AutoMovieEngineVector3.subtract(
        arc.ankle,
        AutoMovieEngineVector3.scale(forward, length * ratio * (1 - ratio)),
      ),
    };
  }
  function plant(
    side: AutoMovieHumanSide,
    start: string,
    end: string,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part: `${side}Foot`,
      kind: "plant",
      start: clock.time(start) / duration,
      end: clock.time(end) / duration,
      support: { kind: "ground" },
    };
  }
  // The pelvis' weight shift and dip over the clock.
  const weighting: (t: number) => number = clock.envelope(
    ["start", "stepOff"],
    ["uncrossed", "returned"],
  );
  const dipping: (t: number) => number = clock.envelope(
    ["crossed", "dip"],
    ["dip", "uncrossOff"],
  );
  const planned: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    clock,
    base: humanBaseStill(duration, entry.posture, [
      plant(lead, "start", "end"),
      plant(rear, "start", "stepOff"),
      plant(rear, "crossed", "uncrossOff"),
      plant(rear, "uncrossed", "end"),
    ]),
    primitives: [
      travelHumanRoot({
        start: 0,
        end: duration,
        offset: (t: number): IAutoMovieMotionHumanRoot.IOffset => {
          const weight: number = weighting(t);
          const dip: number = dipping(t);
          const crossing: number = stepping(t);
          return {
            yaw: 0,
            point: {
              x: transfer.x * weight,
              y:
                transferDrop * weight +
                (landingDrop - transferDrop) * crossing -
                depth * body.measure.hipHeight * dip,
              z:
                transfer.z * weight +
                (approach.z - transfer.z) * crossing -
                0.3 * length * dip,
            },
          };
        },
      }),
      humanLegPlant(body, clock, lead, ["start", "end"], front),
      placeHumanLeg({
        body,
        side: rear,
        start: 0,
        end: duration,
        placement: (
          _: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanFoot.IPlacement => rearAt(t),
        planted: (t: number): boolean => !traveling(t),
      }),
    ],
  });

  // The return retraces the first half. Check each stage boundary and the
  // middle of each stage, using the bones after the rig limits apply.
  const witnesses: number[] = ["start", "stepOff", "crossed", "dip"].map(
    (instant: string): number => clock.time(instant),
  );
  for (let i: number = witnesses.length - 1; i > 0; --i)
    witnesses.push((witnesses[i - 1]! + witnesses[i]!) / 2);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  for (const t of witnesses) {
    const sample: IAutoMovieMotionHumanPosture = planned.posture(t);
    const bones: IAutoMovieResolvedBones = posed(
      resolve({
        ...sample,
        limbs: {
          leftLeg: sample.limbs.leftLeg,
          rightLeg: sample.limbs.rightLeg,
        },
        digits: undefined,
      }).pose,
    );
    if (
      fitsLead(leadPoints(bones), { x: 0, y: 0, z: 0 }, false) &&
      fitsRear(
        rearPoints(bones),
        AutoMovieEngineVector3.subtract(rearAt(t).ankle, rearEntry.ankle),
        traveling(t),
      )
    )
      continue;
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "depth",
      value: depth,
      reason: `the curtsy does not fit the planted footprints and swing clearance at ${((100 * t) / duration).toFixed(1)}% of its duration`,
      fix: "use a shallower dip or start from a narrower flat-foot stance",
    });
  }
  return planned;
}

/*
 * Read the same named sole sockets and outline corners from a displayed foot.
 */
function prepareSolePoints(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
  // The outline's corners with the bone each rides.
  const outline: {
    place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    >;
    at: number;
  }[] = HumanFootOutline(body, side).map(
    (frame: IAutoMovieHumanoidSurfaces.IFrame) => ({
      place:
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          frame,
        ),
      at: AutoMovieEngineBoneIndex[frame.bone],
    }),
  );
  const sockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, side);
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] => [
    ...sockets(bones).map((socket): IAutoMovieVector3 => socket.point),
    ...outline.map(
      ({ place, at }): IAutoMovieVector3 => place(bones[at]!).point,
    ),
  ];
}

/*
 * Check corresponding footprint points for rotation and translation errors as
 * well as clearance.
 */
function prepareFitsFoot(
  entry: readonly IAutoMovieVector3[],
  floor: number,
): (
  points: readonly IAutoMovieVector3[],
  offset: IAutoMovieVector3,
  swinging: boolean,
) => boolean {
  return (
    points: readonly IAutoMovieVector3[],
    offset: IAutoMovieVector3,
    swinging: boolean,
  ): boolean =>
    points.every(
      (point: IAutoMovieVector3, i: number): boolean =>
        point.y >= floor - CurtsyData.FIT &&
        (swinging
          ? point.y > floor
          : i >= HUMAN_FOOT_SOCKETS.length ||
            point.y <= floor + CurtsyData.FIT) &&
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            point,
            AutoMovieEngineVector3.add(entry[i]!, offset),
          ),
        ) <= CurtsyData.FIT,
    );
}
