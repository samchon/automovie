import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { prepareHumanFootSole } from "../foot-support/prepareHumanFootSole";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import {
  HUMAN_BIKE_TRANSFER_DATA_INTERVALS,
  HUMAN_BIKE_TRANSFER_DATA_SIDES,
} from "./HumanBikeTransferData";
import { humanMountOffPlan } from "../rider-placement/mount-transfers/HumanMountOff";
import { prepareStoppedBicycle } from "./humanBikeTransferLine";
import { prepareHumanBikeTransferLine } from "./prepareHumanBikeTransferLine";
import { prepareSocket as seatedPrepareSocket } from "../seated-placement/seated/prepareSocket";
import { plan as sitPlan } from "../seated-placement/sit/plan";
import { popliteal as seatedPopliteal } from "../seated-placement/seated/popliteal";

/**
 * Enter or leave the same stopped bicycle at a race boundary, using the
 * high-seat transfer and its displayed floor contacts. World Triathlon
 * Competition Rules §7.1(h,j) require a complete ground foot contact past the
 * mount line and short of the dismount line. This law checks the sole geometry
 * against a plane in the trajectory frame and emits that event. See
 * https://www.triathlonmanitoba.ca/wp-content/uploads/World-Triathlon_Competition-Rules_20260429.pdf
 * .
 *
 * The scenic bicycle is authored independently while stopped or wheeled. Rack
 * and helmet choreography are separate equipment actions.
 */
export const HumanBikeTransfer: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBikeTransfer> =
  {
    name: "bikeTransfer",
    interrupts: {},
    yields: [],
    plan: planHumanBikeTransfer,
  };

/**
 * Enter or leave the same stopped bicycle at a race boundary, using the
 * high-seat transfer and its displayed floor contacts. World Triathlon
 * Competition Rules §7.1(h,j) require a complete ground foot contact past the
 * mount line and short of the dismount line. This law checks the sole geometry
 * against a plane in the trajectory frame and emits that event. See
 * https://www.triathlonmanitoba.ca/wp-content/uploads/World-Triathlon_Competition-Rules_20260429.pdf
 * .
 *
 * The scenic bicycle is authored independently while stopped or wheeled. Rack
 * and helmet choreography are separate equipment actions.
 */
function planHumanBikeTransfer(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBikeTransfer>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params, offset: start }: typeof context = context;
  const { line, mode, on }: typeof params = params;
  const mount: boolean = mode === "mount";

  const seatedOnBicycle: boolean = entry.supports.some(
    (support): boolean =>
      support.part === "seat" &&
      support.support.kind === "prop" &&
      support.support.subject === on,
  );
  if (
    mount
      ? entry.base.kind !== "standing"
      : entry.base.kind !== "seated" || !seatedOnBicycle
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entry.base.kind,
      feasible: {
        kind: "alternatives",
        values: [mount ? "standing" : "seated"],
      },
      reason: mount
        ? "the stop mount starts on the ground"
        : "the dismount starts seated on the named bicycle",
      fix: mount
        ? "stop beside the bicycle with a full floor plant"
        : "ride the same bicycle to a stop first",
    });

  const bicycle: ReturnType<typeof context.prop> = context.prop(on);
  const stopped: IAutoMovieRigidTransform = bicycle.frame(start);
  const seat: ReturnType<
    ReturnType<typeof AutoMovieMotionHumanObject.prepareSeat>
  > = AutoMovieMotionHumanObject.prepareSeat(
    { affordances: bicycle.prop.affordances ?? [] },
    "saddle",
  )(stopped);
  // The pedals' live points at a second, those the bicycle declares.
  const leftPedal: ReturnType<NonNullable<typeof bicycle.prop.point>> | undefined =
    bicycle.prop.point?.("leftPedal");
  const rightPedal: ReturnType<NonNullable<typeof bicycle.prop.point>> | undefined =
    bicycle.prop.point?.("rightPedal");
  function pedalsAt(
    t: number,
  ): Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> {
    const state: Readonly<Record<string, number>> = bicycle.state?.(t) ?? {};
    const left: IAutoMovieVector3 | undefined = leftPedal?.(t, state)?.point;
    const right: IAutoMovieVector3 | undefined = rightPedal?.(t, state)?.point;
    return {
      ...(left === undefined ? {} : { left }),
      ...(right === undefined ? {} : { right }),
    };
  }
  const pedals: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> =
    pedalsAt(start);
  if (pedals.left === undefined || pedals.right === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: on,
      feasible: null,
      reason: "the bicycle lacks both live pedal contacts",
      fix: "bind the saddle and both posed pedals of the same bicycle",
    });
  const socket: IAutoMovieVector3 = seatedPrepareSocket(body)(entry.posture);
  const plan: IAutoMovieMotionHumanActionPlan = mount
    ? sitPlan({
        ...context,
        params: { seat: { ...seat, footrests: pedals } },
      })
    : humanMountOffPlan(
        { ...context, params: {} },
        socket,
        socket.y / seatedPopliteal(body),
      );

  const still: ReturnType<typeof prepareStoppedBicycle> =
    prepareStoppedBicycle(stopped, {
      left: pedals.left,
      right: pedals.right,
    });
  for (
    let index: number = 1;
    index <= HUMAN_BIKE_TRANSFER_DATA_INTERVALS;
    ++index
  ) {
    const t: number =
      start + (plan.end * index) / HUMAN_BIKE_TRANSFER_DATA_INTERVALS;
    const frame: IAutoMovieRigidTransform = bicycle.frame(t);
    const now: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> =
      pedalsAt(t);
    if (still(frame, now)) continue;
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: t,
      feasible: null,
      reason: "the bicycle or pedals move during the stopped transfer",
      fix: "hold the frame and crank at the boundary for the whole mount or dismount",
    });
  }

  const beyond: (sole: readonly IAutoMovieVector3[]) => boolean =
    prepareHumanBikeTransferLine(line, mount);
  /**
   * Whether an entire displayed sole is on the floor on the required side of
   * the line.
   */
  const soles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanFootSole>
  > = {
    left: prepareHumanFootSole(body, "left"),
    right: prepareHumanFootSole(body, "right"),
  };
  function qualifies(
    side: AutoMovieHumanSide,
    bone: IAutoMovieResolvedBone,
  ): boolean {
    return beyond(
      soles[side]({
        ankle: bone.worldPosition,
        rotation: bone.worldRotation,
      }),
    );
  }
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const entryBones: IAutoMovieResolvedBones = posed(entry.pose);
  const plants: number[] = [];
  for (const side of HUMAN_BIKE_TRANSFER_DATA_SIDES) {
    const part: `${typeof side}Foot` = `${side}Foot`;
    if (mount) {
      if (
        entry.feet[side].planted &&
        !entry.supports.some(
          (support): boolean =>
            support.part === part && support.support.kind !== "ground",
        ) &&
        qualifies(side, entryBones[AutoMovieEngineBoneIndex[part]]!)
      )
        plants.push(0);
      continue;
    }

    const landing: IAutoMovieMotionHumanContactWindow | undefined =
      plan.contacts.find(
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          window.part === part &&
          window.kind === "plant" &&
          window.support.kind === "ground" &&
          window.end === 1,
      );
    if (landing === undefined) continue;
    const achieved: IAutoMovieResolvedBones = posed(
      resolve(plan.posture(landing.start * plan.end)).pose,
    );
    if (qualifies(side, achieved[AutoMovieEngineBoneIndex[part]]!))
      plants.push(landing.start);
  }
  const plant: number = Math.min(...plants);
  if (plant === Infinity)
    throw new AutoMovieMotionHumanRefusal({
      kind: "rule",
      axis: "line",
      value: line,
      feasible: null,
      reason: mount
        ? "no full grounded sole is beyond the mount line"
        : "no full landing sole is before the dismount line",
      fix: "adjust the stopping point so a whole foot lands on the required side of the line",
    });

  return {
    ...plan,
    events: [
      ...plan.events,
      {
        name: mount ? "mountLinePlant" : "dismountLinePlant",
        time: plant * plan.end,
      },
    ].sort((a, b): number => a.time - b.time),
    contacts: plan.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow =>
        window.part === "seat" ||
        ((window.part === "leftFoot" || window.part === "rightFoot") &&
          (mount ? window.end === 1 : window.start === 0))
          ? { ...window, support: { kind: "prop", subject: on } }
          : window,
    ),
  };
}
