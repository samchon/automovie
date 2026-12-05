import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBaseClimbRope,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { planHumanHang } from "../suspension-exercise/planHumanHang";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareBaseEntryGrip } from "../grasp/prepareBaseEntryGrip";
import { prepareBaseRopeStations } from "./prepareBaseRopeStations";
import { readBaseRopeTranslation } from "./readBaseRopeTranslation";
import { readHumanFrameProp } from "../reference-frames/readHumanFrameProp";
import { entry as humanSupportCarryEntry } from "../carrier-support/human-support-carry/entry";
import type { IOn as IRopeHoldsOn } from "../rope/rope-holds/IOn";
import { on as ropeHoldsOn } from "../rope/rope-holds/on";
import type { IStep as IRopeHoldsStep } from "../rope/rope-holds/IStep";
import type { IClock as IRopeHoldsClock } from "../rope/rope-holds/IClock";
import { clock as ropeHoldsClock } from "../rope/rope-holds/clock";
import { oneFootAtATime as ropeHoldsOneFootAtATime } from "../rope/rope-holds/oneFootAtATime";

/** Fit a signed station change in the vertical line's opening frame. */
export function prepareBaseRopeCourse(
  action: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBaseClimbRope,
  hands: readonly AutoMovieHumanSide[],
  start: number,
  horizon?: number,
): IHumanPlan & { anchorVelocity?: IAutoMovieVector3 } {
  const { rise } = route;
  const { entity, site } = route.line;
  if (!Number.isFinite(rise) || rise === 0)
    throw refusal("parameter", "route.rise", rise, "the signed travel must be finite and nonzero", "give metres up or down the rope");
  if (hands.length === 0 || hands.length > 2 || hands[0] === hands[1])
    throw refusal("affordance", "hands", hands, "a course needs one hand or two distinct hands", "name the hands available on the rope");
  if (route.feet === false)
    throw refusal("affordance", "route.feet", false, "this vertical course transfers its weight on a foot lock", "allow both feet to lock around the line");
  const { body, entry } = action;
  const standing: boolean = entry.base.kind === "standing";
  if ((standing && rise < 0) || (!standing && entry.base.kind !== "hanging"))
    throw refusal("base", "base", entry.base.kind, "a descent needs an entered rope hold; a climb can enter from the floor", "start hanging on this line or stand at its foot before ascending");

  const reader: IAutoMovieMotionHumanPropReader | undefined = entity === undefined || entity === action.subject
    ? undefined
    : readHumanFrameProp(action, entity);
  const bar: IAutoMovieAffordance | undefined = reader?.prop.affordances?.find(
    ({ id, kind }): boolean => id === site && kind === "bar",
  );
  const length: number = Math.abs(
    (bar?.length ?? 0) * (bar?.frame.scale.x ?? 1),
  );
  if (reader === undefined || entity === undefined || !Number.isFinite(length) || length <= 0 || reader.prop.fixed !== true || reader.prop.soft !== undefined)
    throw refusal("affordance", "route.line", route.line, "a climb bears on a rigid fixture's finite bar", "name a rigid vertical rope or pole bar");
  const { prop } = reader;
  const velocity: IAutoMovieVector3 | undefined = readBaseRopeTranslation(
    prop.motion,
  );
  if (prop.motion !== undefined && (velocity === undefined || prop.point !== undefined ||
      prop.poseAt !== undefined || prop.tracks !== undefined ||
      (prop.articulate !== undefined && prop.hasArticulations !== false)))
    throw refusal("affordance", "route.line", route.line,
      "the moving bar has no proven rigid horizontal translation",
      "keep the bar still or give its prop the motion from Base.ropeTranslation");
  if (velocity !== undefined && standing)
    throw refusal("base", "base", entry.base.kind,
      "a translating bar requires an already established foot lock and grip",
      "enter hanging on this bar before changing stations");
  const at = velocity === undefined
    ? { ...action, offset: action.offset + start }
    : action;
  const opening = reader.frame(at.offset);
  const context: IAutoMovieMotionHumanActionContext = velocity === undefined
    ? at
    : {
        ...at,
        entry: humanSupportCarryEntry(at, {
          ...opening,
          support: { kind: "prop", subject: entity },
          velocity,
          acceleration: { x: 0, y: 0, z: 0 },
        }),
      };
  const placed: IAutoMovieMotionHumanFrame.IPlaceResult = AutoMovieMotionHumanFrame.bar(
    context,
    { target: route.line, time: 0 },
  );
  if (!placed.success) throw new AutoMovieMotionHumanRefusal(placed);
  const { position, rotation } = placed.frame;
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    FORWARD,
  );
  if (axis.y < Math.cos(AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * AutoMovieEngineQuaternion.DEG2RAD))
    throw refusal("affordance", "route.line", route.line, "the named bar is not vertical", "turn the bar's length axis vertically");
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    UP,
  );
  const minimum: number = position.y - axis.y * length / 2;
  const maximum: number = position.y + axis.y * length / 2;
  const atHeight = (height: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.addScaled(
      position,
      axis,
      (height - position.y) / axis.y,
    );
  const held: IRopeHoldsOn = ropeHoldsOn(context, entity, site);
  const posed: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const step: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "rope.step" },
  );
  const beat: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "rope.beat" },
  );
  const upper: number = opening.position.y + body.measure.shoulderHeight + arm / 2;
  const spacing: number = step.value * arm;
  const heights: Record<AutoMovieHumanSide, number> = {
    left: upper - spacing,
    right: upper,
  };
  const entered = standing ? undefined : prepareBaseEntryGrip(context);
  for (const side of hands) {
    if (entered === undefined) AutoMovieMotionHumanEntry.free(context, { side, axis: "hands" });
    else {
      if (!entered(side, onLine)) refuseEntryHold(`${side}Hand`);
      const grip: IAutoMovieVector3 = AutoMovieMotionHumanObject.prepareGrip(body, { side })(
        posed,
      ).position;
      if (AutoMovieEngineVector3.distance(grip, atHeight(grip.y)) > AutoMovieEngineFilmTolerance.SITE)
        throw refusal("reach", "route.line", grip, "the displayed entry grip misses the line", "enter holding this rope before changing stations");
      heights[side] = grip.y;
    }
  }
  const bearing: AutoMovieHumanSide = hands[0]!;
  const other: AutoMovieHumanSide = bearing === "left" ? "right" : "left";
  const paired: boolean = hands.length === 2;
  const leading: AutoMovieHumanSide = !paired || heights[bearing] > heights[other]
    ? bearing
    : other;
  const trailing: AutoMovieHumanSide = leading === "left" ? "right" : "left";
  const high: number = heights[leading];
  const low: number = paired ? heights[trailing] : high;
  if (paired && high - low < AutoMovieEngineFilmTolerance.SITE)
    throw refusal("reach", "hands", high - low, "the two entry hands need separate rope stations", "enter with one grip above the other");

  const ground: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
    left: posed[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
    right: posed[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
  };
  const defaults: IAutoMovieMotionHumanDefault.IUse[] = [step.use, beat.use];
  const feet: Record<AutoMovieHumanSide, IAutoMovieVector3> = { ...ground };
  if (standing) {
    const lock: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
      context,
      { key: "rope.lock" },
    );
    const split: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
      context,
      { key: "rope.split" },
    );
    defaults.push(lock.use, split.use);
    const level: number = (paired ? low : upper - spacing) - lock.value * body.measure.hipHeight;
    const lateral: IAutoMovieVector3 = humanFrameForward(
      entry.posture.yaw + 90,
    );
    feet.left = AutoMovieEngineVector3.addScaled(atHeight(level), lateral, split.value);
    feet.right = AutoMovieEngineVector3.addScaled(atHeight(level), lateral, -split.value);
  } else {
    admitEntryHold("leftFoot");
    admitEntryHold("rightFoot");
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(feet.left, feet.right)(
      0.5,
    );
    if (AutoMovieEngineVector3.distance(middle, atHeight(middle.y)) > AutoMovieEngineFilmTolerance.SITE)
      throw refusal("reach", "route.feet", middle, "the displayed feet do not straddle the line", "enter with a seated foot lock on this rope");
  }
  const lowest: number = Math.min(low, feet.left.y, feet.right.y);
  if (lowest + Math.min(0, rise) < minimum || high + Math.max(0, rise) > maximum)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach", axis: "route.rise", value: rise,
      feasible: { kind: "range", minimum: minimum - lowest, maximum: maximum - high, unit: "m" },
      reason: "the grip or foot lock would pass an end of the line",
      fix: "shorten the move or stage a longer rope",
    });

  const climbing: IAutoMovieMotionHumanLieDown.IPose = {
    pitch: 0, roll: 0,
    joints: {
      leftUpperLeg: [60, 5, 0], rightUpperLeg: [60, 5, 0],
      leftLowerLeg: [90, 0, 0], rightLowerLeg: [90, 0, 0],
      ...(hands.includes("left") ? {
        ...HumanHandShape("left", "fist"), leftUpperArm: [150, 15, 0], leftLowerArm: [50, 0, 0],
      } : {}),
      ...(hands.includes("right") ? {
        ...HumanHandShape("right", "fist"), rightUpperArm: [150, 15, 0], rightLowerArm: [50, 0, 0],
      } : {}),
    },
  };
  const grips: Record<AutoMovieHumanSide, IAutoMovieMotionHumanBase.IHold> = {
    left: hand("left", heights.left),
    right: hand("right", heights.right),
  };
  const stops: IRopeHoldsStep[] = [];
  const lockAt = (side: AutoMovieHumanSide, shift: number): IAutoMovieMotionHumanBase.IHold => ({
    effector: { type: "foot", side },
    target: held.at(
      AutoMovieEngineVector3.addScaled(feet[side], axis, shift / axis.y),
      UP,
    ),
  });
  let locked: IAutoMovieMotionHumanBase.IHold[] = [
    lockAt("left", 0),
    lockAt("right", 0),
  ];
  if (standing) {
    const floor: IAutoMovieMotionHumanBase.IHold[] = (["left", "right"] as const).map(
      (side): IAutoMovieMotionHumanBase.IHold => ({
        effector: { type: "foot", side },
        target: { type: "surface", under: ground[side] },
      }),
    );
    add("floor", floor);
    add("grip", [...floor, ...hands.map((side) => grips[side])]);
  }
  add(
    "lock",
    [...hands.map((side) => grips[side]), ...locked],
    standing ? climbing : undefined,
  );
  const stations = paired
    ? prepareBaseRopeStations(high, high - low, rise).map(
        ({ side, height }) => ({
          side: side === "right" ? leading : trailing,
          height,
        }),
      )
    : Array.from({ length: Math.ceil(Math.abs(rise) / spacing) }, (_, i) => ({
        side: bearing,
        height: high + Math.sign(rise) * Math.min(Math.abs(rise), (i + 1) * spacing),
      }));
  // On a two-hand ascent the feet seat higher before either hand reaches.
  // Federal Department of Defence, Civil Protection and Sport, Climbing,
  // introduction to the S-wrap and J-hook: https://mil-sport.ch/en/topics/hauptteil/hindernis-und-klettertechnik/klettern
  const lockBeforeGrip: boolean = paired && rise > 0;
  let lockShift: number = 0;
  for (const { side, height } of stations) {
    heights[side] = height;
    if (lockBeforeGrip) shiftLock(Math.max(heights.left, heights.right) - high);
    grips[side] = hand(side, height);
    const holding: IAutoMovieMotionHumanBase.IHold[] = hands.map(
      (on) => grips[on],
    );
    add(`hand${stops.length}`, [...holding, ...locked], climbing);
    if (!lockBeforeGrip) shiftLock((paired ? Math.min(heights.left, heights.right) : height) - low);
  }
  const clock: IRopeHoldsClock = ropeHoldsClock(
    context,
    ropeHoldsOneFootAtATime(stops),
    undefined,
  );
  const through: boolean = velocity !== undefined || (reader.restsThrough?.(context.offset + (horizon ?? clock.phases.end)) ??
    (reader.prop.motion === undefined && reader.prop.point === undefined && reader.prop.poseAt === undefined &&
      reader.prop.tracks === undefined && (reader.prop.articulate === undefined || reader.prop.hasArticulations === false)));
  if (!through)
    throw refusal("affordance", "route.line", route.line, "the line must remain stationary over the entire climb", "keep this bar fixed until the course ends");
  const clearance: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "hang.clearance" },
  );
  const plan: IHumanPlan = planHumanHang(context, clock, (from, into) => [
    AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.prepareLerp(from, into)(0.5),
      normal,
      clearance.value,
    ),
  ]);
  return {
    ...plan,
    base: { kind: "hanging" },
    ...(velocity === undefined ? {} : { anchorVelocity: velocity }),
    defaults: [...defaults, clearance.use, ...(plan.defaults ?? [])],
    contacts: plan.contacts.map((contact): IAutoMovieMotionHumanContactWindow =>
      contact.support.kind === "prop"
        ? {
            ...contact,
            support: { ...contact.support, carries: false, affordance: site },
          }
        : contact,
    ),
  };

  function hand(side: AutoMovieHumanSide, height: number): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "hand", side },
      target: held.at(atHeight(height), normal),
    };
  }

  function add(time: string, holds: readonly IAutoMovieMotionHumanBase.IHold[], prefer?: IAutoMovieMotionHumanLieDown.IPose): void {
    stops.push({
      stance: { time, holds, ...(prefer === undefined ? {} : { prefer }) },
      duration: beat.value,
    });
  }

  function shiftLock(shift: number): void {
    if (shift === lockShift) return;
    lockShift = shift;
    locked = [lockAt("left", shift), lockAt("right", shift)];
    add(
      `lock${stops.length}`,
      [...hands.map((side) => grips[side]), ...locked],
      climbing,
    );
  }

  function admitEntryHold(part: IAutoMovieMotionHumanContactWindow["part"]): void {
    const contact = AutoMovieMotionHumanEntry.support(context, part);
    if (contact?.support.kind === "prop" && onLine(contact.support)) return;
    refuseEntryHold(part);
  }

  function onLine(support: IAutoMovieMotionHumanContactWindowPropSupport): boolean {
    return support.subject === entity && (support.affordance === site || support.point === site);
  }

  function refuseEntryHold(part: IAutoMovieMotionHumanContactWindow["part"]): never {
    throw refusal(
      "base",
      "route.line",
      part,
      `the entering ${part} does not hold this line`,
      "enter on the named vertical rope with its foot lock",
    );
  }
}

function refusal(
  kind: ConstructorParameters<typeof AutoMovieMotionHumanRefusal>[0]["kind"],
  axis: string,
  value: unknown,
  reason: string,
  fix: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({ kind, axis, value, reason, fix });
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
