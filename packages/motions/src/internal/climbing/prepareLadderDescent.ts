import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanLadder,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { HangBracedLimb } from "../locomotion/HangBracedLimb";
import type { IHangBracedHold } from "../locomotion/IHangBracedHold";
import type { IHangBracedStance } from "../locomotion/IHangBracedStance";
import { planHangBraced } from "../locomotion/planHangBraced";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { IPair as ILadderAccessRailsPair } from "./ladder-access-rails/IPair";
import { prepareRead as ladderAccessRailsPrepareRead } from "./ladder-access-rails/prepareRead";
import { FLOOR_STANCE as PLAN_LADDER_ACCESS_BOUNDS_FLOOR_STANCE } from "./plan-ladder-access-bounds/FLOOR_STANCE";
import { RELEASE as PLAN_LADDER_ACCESS_BOUNDS_RELEASE } from "./plan-ladder-access-bounds/RELEASE";
import { BEAT as PLAN_LADDER_ACCESS_BOUNDS_BEAT } from "./plan-ladder-access-bounds/BEAT";
import type { IRail as ILadderAccessRailsRail } from "./ladder-access-rails/IRail";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/** Reverse a fixed ladder course. */
export function prepareLadderDescent(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  ladder: IAutoMovieMotionHumanLadder.ILadder,
  count: number,
  grips: "rungs" | "rails",
): IAutoMovieMotionHumanActionPlan {
  AutoMovieMotionHumanEntry.base(context, ["hanging"]);
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const prop = context.prop(subject);
  const { motion, point, poseAt, hasArticulations, mounted, worn, held } = prop.prop;
  if (
    motion !== undefined || point !== undefined || poseAt !== undefined ||
    hasArticulations === true || mounted !== undefined || worn !== undefined ||
    held !== undefined
  )
    refuse("ladder", subject, "the entered ladder must stay fixed during descent");
  const frame: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame(
    ladder.frame,
  );
  const rails: ILadderAccessRailsPair | undefined = grips === "rails"
    ? ladderAccessRailsPrepareRead(prop, frame)(context.offset)
    : undefined;
  if (grips === "rails" && rails === undefined)
    refuse("route.grips", grips, "both side rails must be present on the ladder");
  const rungs: readonly IAutoMovieMotionHumanLadder.IRung[] = ladder.rungs!;
  const shown = body.poseResolution.resolveMap(entry.pose);
  const incoming: Record<HangBracedLimb, IEnteredHold> = {
    leftHand: read("left", "leftHand", rails?.left),
    rightHand: read("right", "rightHand", rails?.right),
    leftFoot: read("left", "leftFoot"),
    rightFoot: read("right", "rightFoot"),
  };
  const top: number = incoming.leftFoot.level;
  if (top !== incoming.rightFoot.level)
    refuse("base", top, "both feet must enter on the same rung");
  const bottom: number = top - count;
  if (bottom < 0 || incoming.leftHand.level <= count || incoming.rightHand.level <= count)
    refuse("route.rungs", -count, "the descent runs beyond the entered footholds or grippable material");

  const ground: boolean = bottom === 0;
  const floorPoint: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: {
      type: "surface",
      under: frame.point({ x: 0, y: 0, z: -PLAN_LADDER_ACCESS_BOUNDS_FLOOR_STANCE }),
    },
  })(0).position;
  const floor: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    floorPoint,
    ladder.frame.yaw,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(
    body,
  );
  const floorPose = resolve(floor).pose;
  const floorEntry: IAutoMovieMotionHumanEntryState = {
    ...entry,
    posture: { ...floor, joints: entry.posture.joints },
    pose: floorPose,
    feet: { left: groundFoot("left"), right: groundFoot("right") },
  };
  const setup: number = PLAN_LADDER_ACCESS_BOUNDS_RELEASE;
  const beat: number = PLAN_LADDER_ACCESS_BOUNDS_BEAT;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "course",
        length: setup + ORDER.length * count * beat,
        fixed: true,
      },
    ],
  });
  const stances: IHangBracedStance[] = [];
  const events: IAutoMovieMotionEvent[] = [];
  let holds: IHangBracedStance["holds"] = {
    leftHand: hold("leftHand", count),
    rightHand: hold("rightHand", count),
    leftFoot: hold("leftFoot", count),
    rightFoot: hold("rightFoot", count),
  };
  stances.push({ time: setup, holds });
  let move: number = 0;
  for (let remaining: number = count - 1; remaining >= 0; --remaining)
    for (const limb of ORDER) {
      holds = { ...holds, [limb]: hold(limb, remaining) };
      const time: number = setup + ++move * beat;
      stances.push({ time, holds });
      const step: number = remaining + 1;
      const release: number = (ORDER.length * count - move) * beat;
      events.push(
        { name: `${limb}Release${step}`, time: release },
        { name: `${limb}Contact${step}`, time: release + beat },
      );
    }
  const source: IAutoMovieMotionHumanActionPlan = planHangBraced(
    { ...context, entry: floorEntry },
    phases.clock,
    stances,
  );
  const end: number = ground ? source.end : source.end - setup;
  const opening: IAutoMovieMotionHumanPosture = source.posture(source.end);
  const opened = body.poseResolution.resolveMap(resolve(opening).pose);
  for (const limb of ORDER) {
    const index: number = AutoMovieEngineBoneIndex[limb];
    if (AutoMovieEngineVector3.distance(shown[index]!.worldPosition, opened[index]!.worldPosition) > AutoMovieEngineFilmTolerance.JUMP)
      refuse("base", limb, "the displayed limb cannot continue onto the fitted descending course");
  }
  if (ground)
    events.push(
      { name: "handsOff", time: source.end - setup },
      { name: "ground", time: source.end - setup - beat },
    );
  const { still: _still, ...moving }: IAutoMovieMotionHumanActionPlan = source;
  return {
    ...moving,
    end,
    base: { kind: ground ? "standing" : "hanging" },
    events: events.sort((a, b): number => a.time - b.time),
    contacts: source.contacts.map(
      (window): IAutoMovieMotionHumanContactWindow => ({
        ...window,
        start: (1 - window.end) * source.end / end,
        end: Math.min(1, (1 - window.start) * source.end / end),
      }),
    ),
    posture: (t) => source.posture(source.end - t),
  };

  function groundFoot(side: AutoMovieHumanSide): IAutoMovieMotionHumanEntryState.IFoot {
    const leg: IAutoMovieHumanLimbGoal = floor.limbs[`${side}Leg`]!;
    return {
      ...entry.feet[side],
      ankle: leg.point,
      rotation: leg.rotation!,
      planted: true,
    };
  }

  function read(
    side: AutoMovieHumanSide,
    limb: HangBracedLimb,
    rail?: ILadderAccessRailsRail,
  ): IEnteredHold {
    const hand: boolean = limb.endsWith("Hand");
    const from: IAutoMovieMotionHumanEntryState.IFrom | undefined = entry.from;
    // Fixed grips are carried on the preceding motion's contact windows.
    const contact: IAutoMovieMotionHumanEntryState.ISupport | null | undefined =
      AutoMovieMotionHumanEntry.support(context, limb) ?? (hand && from !== undefined
        ? from.motion.contacts.find((hold): boolean => hold.part === limb && hold.kind === "grip" &&
          hold.start <= from.share && (hold.end === 1 || from.share < hold.end))
        : undefined);
    const support: IAutoMovieMotionHumanContactWindow.ISupport | undefined = contact?.support;
    if (support?.kind !== "prop" || support.subject !== subject ||
      contact?.kind !== (hand ? "grip" : "plant"))
      return refuse("base", limb, "the displayed limb must already bear on the selected ladder");
    const site: string | undefined = support.affordance ?? support.point?.split("@")[0];
    const datum: IAutoMovieVector3 = hand
      ? AutoMovieEngineVector3.add(
          shown[AutoMovieEngineBoneIndex[limb]]!.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            shown[AutoMovieEngineBoneIndex[limb]]!.worldRotation,
            humanHandPrepareOffset(body, side, "grip", "relaxed")().point,
          ),
        )
      : prepareHumanFootPoint(body, side, "ball")()(entry.feet[side]);
    const level: number = rail === undefined
      ? rungs.findIndex((rung): boolean => rung.id === site) + 1
      : rungs.reduce(
          (best, rung, i): number =>
            Math.abs(rung.center.y - datum.y) < Math.abs(rungs[best - 1]!.center.y - datum.y)
              ? i + 1
              : best,
          1,
        );
    if (level === 0 || (rail !== undefined && site !== rail.id))
      return refuse(hand ? "route.grips" : "base", site, "the entered support does not name the requested bar");
    const rung: IAutoMovieMotionHumanLadder.IRung = rungs[level - 1]!;
    const origin: IAutoMovieVector3 = rail?.center ?? (hand
      ? rung.center
      : AutoMovieEngineVector3.add(rung.center, rung.crown));
    const axis: IAutoMovieVector3 = rail?.axis ?? rung.axis;
    const along: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(datum, origin),
      axis,
    );
    const on: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      origin,
      axis,
      along,
    );
    const radius: number = rail === undefined ? rung.radius :
      (prop.prop.affordances?.find((item): boolean => item.id === rail.id)?.aperture ?? 2 * rung.radius) / 2;
    if (Math.abs(along) > (rail?.half ?? rung.width / 2) ||
      AutoMovieEngineVector3.distance(datum, on) > radius + AutoMovieEngineFilmTolerance.SITE)
      return refuse("base", limb, "the displayed contact does not meet the entered bar material");
    return { level, point: on, support };
  }

  function hold(limb: HangBracedLimb, down: number): IHangBracedHold {
    const entered: IEnteredHold = incoming[limb];
    const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
    const hand: boolean = limb.endsWith("Hand");
    const level: number = entered.level - down;
    if (level === 0)
      return {
        point: prepareHumanFootPoint(body, side, "ball")()(floorEntry.feet[side]),
        normal: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 },
        floor: true, kind: "bear", step: false, support: { kind: "ground" },
      };
    const rung: IAutoMovieMotionHumanLadder.IRung = rungs[level - 1]!;
    const rail: ILadderAccessRailsRail | undefined = hand
      ? rails?.[side]
      : undefined;
    const site: string = rail?.id ?? rung.id;
    const material: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: subject, site },
    })(0);
    const upper: IAutoMovieMotionHumanLadder.IRung = rungs[entered.level - 1]!;
    const lane: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(entered.point, upper.center),
      upper.axis,
    );
    const next: IAutoMovieVector3 = rail === undefined
      ? AutoMovieEngineVector3.addScaled(
          hand
            ? rung.center
            : AutoMovieEngineVector3.add(rung.center, rung.crown),
          rung.axis,
          lane,
        )
      : AutoMovieEngineVector3.addScaled(
          entered.point,
          rail.axis,
          (rung.center.y - upper.center.y) / rail.axis.y,
        );
    if (rail === undefined ? Math.abs(lane) > rung.width / 2
      : Math.abs(AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(next, rail.center), rail.axis)) > rail.half)
      return refuse("route.rungs", rung.id, "a lower rung or rail has no material at the entered grip lane");
    return {
      point: down === 0 ? entered.point : next,
      normal: AutoMovieEngineQuaternion.rotateVector(material.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      along: AutoMovieEngineQuaternion.rotateVector(material.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
      floor: false,
      kind: hand ? "grip" : "bear",
      step: false,
      support: down === 0
        ? entered.support
        : { kind: "prop", subject, point: site, carries: false },
    };
  }
}

interface IEnteredHold {
  level: number;
  point: IAutoMovieVector3;
  support: IAutoMovieMotionHumanContactWindow.ISupport;
}

/** Match the four-beat lateral pattern used by ladder ascent. */
const ORDER: readonly HangBracedLimb[] = [
  "rightHand",
  "rightFoot",
  "leftHand",
  "leftFoot",
];

/** Describe a missing material course or an incompatible entered stance. */
function refuse(axis: string, value: unknown, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: axis === "base" ? "base" : "affordance",
    axis,
    value,
    reason,
    fix: "enter on both grips and both footholds of a fixed ladder with enough material below",
  });
}
