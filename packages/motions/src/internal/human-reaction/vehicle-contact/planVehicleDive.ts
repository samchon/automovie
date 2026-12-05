import {
  AutoMovieEngineRigidTransform, AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDive,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanVehicleHit,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanColliderPlacementPlace,
} from "../../collider-placement/prepareHumanColliderPlacementPlace";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { VEHICLE_FRONT_CONTACT_STEP } from "./vehicle-front/VEHICLE_FRONT_CONTACT_STEP";
import type { IVehicleFront } from "./vehicle-front/IVehicleFront";
import { readVehicleFront } from "./vehicle-front/readVehicleFront";
import { readVehicleFrontContact } from "./vehicle-front/readVehicleFrontContact";
import { refuseVehicleFrontContact } from "./vehicle-front/refuseVehicleFrontContact";
import { plan as divePlan } from "../../body-kinematics/dive/plan";

/**
 * Plan a near-miss dive clear of a moving car: the pedestrian stands while the
 * car comes on its trajectory, then dives to the side (`dive`), timed so that every
 * collider of the body has left the car's width when the car's leading face
 * reaches where the legs stood (`vehicleFront.contact`), and stays out of it to
 * the dive's end. The side defaults to the one whose lateral points away from
 * the car's centre line, the nearer edge of its path.
 * Parameter context: The action's context, standing in the car's trajectory.
 * Returns: The plan.
 * When the car never arrives within the horizon, the
 * dive never clears its width, or it arrives before the dive could clear it.
 */
export function planVehicleDive(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanVehicleHit.IDive>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanVehicleHit.IDive = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(p.vehicle);
  const front: IVehicleFront = readVehicleFront(reader, p.vehicle);
  const hips: IAutoMovieVector3 = preparePoseBones(body)(context.entry.pose)[
    AutoMovieEngineBoneIndex.hips
  ]!.worldPosition;
  const arrival: number | undefined = readVehicleFrontContact(
    reader,
    front,
    {
      hips,
      depth: body.measure.thighRadius,
      spread: body.measure.hipHalfWidth,
    },
    context.offset,
    context.offset + (p.horizon ?? 6),
  );
  if (arrival === undefined)
    throw refuseVehicleFrontContact(
      p.vehicle,
      `${p.vehicle}'s trajectory does not reach the pedestrian within the horizon`,
    );
  const frame: IAutoMovieRigidTransform = reader.frame(arrival);
  const at: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(hips);
  // Away from the car's centre line, toward the nearer edge of its path.
  const out: number = at.x >= 0 ? 1 : -1;
  const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    {
      x: out,
      y: 0,
      z: 0,
    },
  );
  const left: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: context.entry.posture.yaw,
  })({ x: 1, y: 0, z: 0 });
  const side: AutoMovieHumanSide =
    p.side ??
    (AutoMovieEngineVector3.dot(left, outward) >= 0 ? "left" : "right");
  const params: IAutoMovieMotionHumanDive.IParams = { kind: "dive", side };
  const leap: IAutoMovieMotionHumanActionPlan = divePlan({
    ...context,
    params,
  });

  // The body is clear while every collider lies outside the car's width,
  // on the side it dives to, in the car's frame at the arrival.
  const clear: (t: number) => boolean = prepareClear(
    body,
    leap,
    frame,
    out,
    front.half,
  );
  let clearing: number | undefined;
  for (
    let k: number = Math.ceil(leap.end / VEHICLE_FRONT_CONTACT_STEP);
    k >= 0;
    k--
  ) {
    const t: number = Math.min(leap.end, k * VEHICLE_FRONT_CONTACT_STEP);
    if (!clear(t)) break;
    clearing = t;
  }
  if (clearing === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "side",
      value: side,
      reason: `a dive to the ${side} never leaves ${p.vehicle}'s width`,
      fix: "dive to the other side, or stand nearer the edge of the car's path",
    });
  const delay: number = arrival - context.offset - clearing;
  if (delay < 0)
    throw refuseVehicleFrontContact(
      p.vehicle,
      `${p.vehicle} arrives ${(-delay).toFixed(3)} s before a dive could clear it`,
    );

  // The dive, shifted to start `delay` after the action's start.
  const total: number = delay + leap.end;
  const arrivalTime: number = arrival - context.offset;
  const shift: (ratio: number) => number = prepareShift(delay, leap.end, total);
  function prepareDelayed(
    source: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    const { prepare, preparePosture, ...plan } = source;
    const contacts: IAutoMovieMotionHumanContactWindow[] = source.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...window,
        start: window.start === 0 ? 0 : shift(window.start),
        end: shift(window.end),
      }),
    );
    return {
      ...plan,
      end: total,
      events: [
        ...source.events.map(
          (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
            ...event,
            time: delay + event.time,
          }),
        ),
        { name: "arrival", time: arrivalTime },
      ],
      contacts,
      ...(source.physicalWindow === undefined || source.physicalWindow === null
        ? {}
        : {
            physicalWindow: {
              start: delay + source.physicalWindow.start,
              end: delay + source.physicalWindow.end,
            },
          }),
      base: { kind: "lying" },
      posture: prepareRead(source.posture),
      ...(preparePosture === undefined
        ? {}
        : {
            preparePosture: (
              channels: readonly AutoMovieMotionHumanChannel[],
            ): IAutoMovieMotionHumanActionPlan.Read =>
              prepareRead(preparePosture.call(source, channels)),
          }),
      ...(prepare === undefined
        ? {}
        : {
            prepare: (): IAutoMovieMotionHumanActionPlan =>
              prepareDelayed(prepare.call(source)),
          }),
    };
  }
  function prepareRead(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
      evaluation?: IAutoMovieMotionHumanEvaluation,
    ): IAutoMovieMotionHumanPosture =>
      read(t < delay ? 0 : t - delay, projection, evaluation);
  }
  return prepareDelayed(leap);
}

/**
 * Prepare the body's clearance of the car's width over the dive.
 * Parameter body: The body.
 * Parameter leap: The dive's plan.
 * Parameter frame: The car's frame at the arrival.
 * Parameter out: The side the dive goes to in the car's frame, 1 or -1.
 * Parameter half: The car's half width, metres.
 * Returns: The reader of whether every collider lies outside the car's width,
 * by a second of the dive.
 */
function prepareClear(
  body: IAutoMovieMotionHumanBody,
  leap: IAutoMovieMotionHumanActionPlan,
  frame: IAutoMovieRigidTransform,
  out: number,
  half: number,
): (t: number) => boolean {
  const local: ReturnType<typeof AutoMovieEngineRigidTransform.prepareLocalPoint> =
    AutoMovieEngineRigidTransform.prepareLocalPoint(frame);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const poseOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const place: ReturnType<
    typeof prepareHumanColliderPlacementPlace<
      ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>[]
    >
  > = prepareHumanColliderPlacementPlace(
    body.colliders.segments,
    (
      segment: IAutoMovieMotionHumanColliders.ISegment,
    ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>[] =>
      segment.shapes.map(
        (
          shape: IAutoMoviePhysicalShape,
        ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds> =>
          AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
      ),
  );
  return (t: number): boolean => {
    const posed: IAutoMovieMotionHumanPosture = leap.posture(t);
    const bones: IAutoMovieResolvedBones = poseOf(resolve(posed).pose);
    for (const { pose, prepared } of place(bones))
      for (const bounds of prepared) {
        const box: IAutoMoviePhysicalShapeBounds.IResult = bounds(pose);
        for (const x of [box.min.x, box.max.x])
          for (const z of [box.min.z, box.max.z]) {
            const corner: IAutoMovieVector3 = local({
              x,
              y: box.min.y,
              z,
            });
            if (out * corner.x <= half) return false;
          }
      }
    return true;
  };
}

/**
 * Prepare the dive's shares on the delayed plan.
 * Parameter delay: The dive's start after the action's start, seconds.
 * Parameter length: The dive's own duration, seconds.
 * Parameter duration: The delayed plan's duration, seconds.
 * Returns: The reader of the delayed plan's share by the dive's share.
 */
function prepareShift(
  delay: number,
  length: number,
  total: number,
): (ratio: number) => number {
  return (ratio: number): number => (delay + ratio * length) / total;
}
