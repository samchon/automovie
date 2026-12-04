import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowSocketSelection,
  IAutoMovieMotionHumanFoot,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { contactWindowSocket } from "../../law/internal/contactWindowSocket";
import { prepareHumanGroundFrame } from "../../law/internal/prepareHumanGroundFrame";
import { prepareHumanColliderPlacementPlace } from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import { AutoMovieMotionHumanAuditMotion } from "./AutoMovieMotionHumanAuditMotion";
import type { HumanAuditFloor } from "./HumanAuditFloor";

/*
 * How a displayed body meets the floor: whether any collider sinks below it,
 * and whether a foot declared planted stays where it stands and on the floor.
 *
 * The floor is the floor under the person
 * (`AutoMovieMotionHumanAuditMotion.prepareFloors`): the ground their bearing contacts
 * declare, none while a prop, a person or the water bears them; a leg is read
 * against the floor under its own foot
 * (`AutoMovieMotionHumanAuditMotion.prepareFeet`), so a person on two treads has one
 * leg over each. A planted foot rolls through the rockers of stance (Perry and
 * Burnfield, Gait Analysis, 2nd ed.): on its heel, flat, then on its ball and
 * its toe pad, so its contact at an instant is its lowest sole socket, the heel
 * winning a tie within a micrometre and then the ball, which keeps a flat foot
 * from flickering between sockets. A socket that is not the lowest is lifted
 * and free to travel. A window that declares the point its law holds
 * (`IAutoMovieMotionHumanContactWindow.socket`: the ball a heel rises about, or
 * the leg goal's own contact) is read at that point throughout instead, so the
 * toe tip rolling under a held ball is not a slip, and a held ball that slides
 * is. A plant window is read at its two ends and at the motion's own grid
 * instants between them, the poses the other checks read as well. Slip is the
 * contact's horizontal distance from where that socket first was the contact in
 * the same plant window, that place held in the frame of the window's support
 * (`IAutoMovieMotionHumanAuditMotion.support`), so a foot planted on a moving
 * deck or tread is carried with it and only its travel on the support counts;
 * lift is the contact's distance from its declared stationary surface, such as
 * the world floor or a stair tread.
 */
export namespace AutoMovieMotionHumanAuditGround {
  /*
   * The deepest any collider sinks below the floor over the motion.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter body: Their body.
   * Parameter rate: Grid samples per second.
   * Returns: Metres below the floor (zero when nothing sinks), with the bone
   * that sinks.
   */
  export function floor(
    motion: IAutoMovieMotionHumanAuditMotion,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditMeasure {
    let worst: IAutoMovieMotionHumanAuditMeasure = {
      value: 0,
      time: 0,
      where: "none",
    };
    const windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[] =
      AutoMovieMotionHumanAuditMotion.windows(motion, subject);
    const under: (t: number) => HumanAuditFloor | null =
      AutoMovieMotionHumanAuditMotion.prepareFloors(motion, subject, windows);
    // A leg is read against the floor under its own foot, the rest of the
    // body against the floor under the person: a person on two treads has
    // one leg over each.
    const underLeft: (t: number, floor: HumanAuditFloor | null) => HumanAuditFloor | null =
      AutoMovieMotionHumanAuditMotion.prepareFeet(motion, "left", windows);
    const underRight: (t: number, floor: HumanAuditFloor | null) => HumanAuditFloor | null =
      AutoMovieMotionHumanAuditMotion.prepareFeet(motion, "right", windows);
    // Each segment's shapes' bounds, prepared once with the segment.
    const place: ReturnType<
      typeof prepareHumanColliderPlacementPlace<
        ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest>[]
      >
    > = prepareHumanColliderPlacementPlace(
      body.colliders.segments,
      (
        segment: IAutoMovieMotionHumanColliders.ISegment,
      ): ReturnType<
        typeof AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest
      >[] =>
        segment.shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): ReturnType<
            typeof AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest
          > => AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest(shape),
        ),
    );
    const bonesAt: (t: number) => IAutoMovieResolvedBones =
      motion.bones(subject);
    for (const t of AutoMovieMotionHumanAuditMotion.grid(0, motion.end, rate)) {
      const floor: HumanAuditFloor | null = under(t);
      if (floor === null) continue;
      const left: HumanAuditFloor | null = underLeft(t, floor);
      const right: HumanAuditFloor | null = underRight(t, floor);
      for (const { bone, pose, shapes, prepared } of place(bonesAt(t)))
        for (let s: number = 0; s < shapes.length; ++s) {
          const leg: AutoMovieHumanSide | undefined =
            LEGS[AutoMovieEngineBoneIndex[bone]];
          const level: HumanAuditFloor | null =
            leg === undefined ? floor : leg === "left" ? left : right;
          if (level === null) continue;
          const depth: number = AutoMovieMotionHumanAuditMotion.depth(
            level,
            pose,
            prepared[s]!,
          );
          if (depth > worst.value)
            worst = { value: depth, time: t, where: bone };
        }
    }
    return worst;
  }

  /*
   * The largest slip of a planted foot within any of its plant windows.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter body: Their body.
   * Parameter rate: Grid samples per second.
   * Returns: Metres, with the action and the foot.
   */
  export function slip(
    motion: IAutoMovieMotionHumanAuditMotion,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditMeasure {
    return plants(motion, subject, body, rate, false);
  }

  /*
   * The farthest a foot is above or below its declared stationary surface
   * within any of its plant windows.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter body: Their body.
   * Parameter rate: Grid samples per second.
   * Returns: Metres, with the action and the foot.
   */
  export function lift(
    motion: IAutoMovieMotionHumanAuditMotion,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditMeasure {
    return plants(motion, subject, body, rate, true);
  }

  /*
   * A planted foot's contact at an instant: the point its window declares held
   * (`IAutoMovieMotionHumanContactWindow.socket`), a named sole socket or a
   * rest-frame point placed by the displayed foot bone, else its lowest sole
   * socket, the heel winning a tie within a micrometre and then the ball.
   * Parameter body: The body.
   * Parameter side: The foot.
   * Parameter declared: The window's held point; none when absent.
   * Returns: The reader of the contact on the displayed bones of an instant.
   */
  export function prepareHeld(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    declared: IAutoMovieMotionHumanContactWindow.Socket | undefined,
    height: (point: IAutoMovieVector3) => number = worldHeight,
  ): (
    bones: IAutoMovieResolvedBones,
  ) => IHeld {
    const sockets: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, side);
    const selection:
      | IAutoMovieMotionHumanContactWindowSocketSelection
      | undefined = contactWindowSocket(declared);
    if (selection?.type === "point") {
      const ankle: number =
        side === "left"
          ? AutoMovieEngineBoneIndex.leftFoot
          : AutoMovieEngineBoneIndex.rightFoot;
      const { point }: typeof selection = selection;
      return (
        bones: IAutoMovieResolvedBones,
      ): IHeld => {
        const foot: IAutoMovieResolvedBone = bones[ankle]!;
        return {
          key: "contact",
          point: AutoMovieEngineVector3.add(
            foot.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, point),
          ),
        };
      };
    }
    if (selection !== undefined) {
      const { name }: typeof selection = selection;
      // The sole's sockets are listed heel, ball and toe.
      const place: number = name === "heel" ? 0 : name === "ball" ? 1 : 2;
      return (bones: IAutoMovieResolvedBones): IHeld => ({
        key: name,
        point: sockets(bones)[place]!.point,
      });
    }
    return (
      bones: IAutoMovieResolvedBones,
    ): IHeld => {
      const sole: IAutoMovieMotionHumanFoot.ISocket[] = sockets(bones);
      let contact: IAutoMovieMotionHumanFoot.ISocket = sole[0]!;
      let lowest: number = height(contact.point);
      for (const socket of sole.values()) {
        const y: number = height(socket.point);
        if (y < lowest - 1e-6) {
          contact = socket;
          lowest = y;
        }
      }
      return { key: contact.socket, point: contact.point };
    };
  }

  /*
   * A planted foot's contact point at an instant, keyed by which point it is.
   */
  export interface IHeld {
    /*
     * The socket's name, or `contact` for a declared rest-frame point.
     */
    key: "contact" | IAutoMovieMotionHumanFoot.ISocket["socket"];

    /*
     * Where it is, world metres.
     */
    point: IAutoMovieVector3;
  }
}

function worldHeight(point: IAutoMovieVector3): number {
  return point.y;
}

/*
 * The side of each leg bone, thigh to toes, which the floor under its own foot
 * bears, by the bone's index.
 */
const LEGS: readonly (AutoMovieHumanSide | undefined)[] =
  AutoMovieEngineBoneNames.map(
    (bone: AutoMovieHumanoidBone): AutoMovieHumanSide | undefined => {
      if (
        bone === "leftUpperLeg" ||
        bone === "leftLowerLeg" ||
        bone === "leftFoot" ||
        bone === "leftToes"
      )
        return "left";
      if (
        bone === "rightUpperLeg" ||
        bone === "rightLowerLeg" ||
        bone === "rightFoot" ||
        bone === "rightToes"
      )
        return "right";
      return undefined;
    },
  );

/*
 * The worst slip, or the worst height off the floor, over every foot plant
 * window.
 */
function plants(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  rate: number,
  height: boolean,
): IAutoMovieMotionHumanAuditMeasure {
  let worst: IAutoMovieMotionHumanAuditMeasure = {
    value: 0,
    time: 0,
    where: "none",
  };
  const times: number[] = AutoMovieMotionHumanAuditMotion.grid(
    0,
    motion.end,
    rate,
  );
  for (const window of AutoMovieMotionHumanAuditMotion.windows(
    motion,
    subject,
  )) {
    const part: string = window.contact.part;
    const surface: IAutoMovieMotionHumanContactWindow.ISupport =
      window.contact.support;
    const inclined: boolean = surface.kind === "ground" && surface.frame !== undefined;
    if (
      (window.contact.kind !== "plant" && !(height && inclined && window.contact.kind === "pivot")) ||
      (part !== "leftFoot" && part !== "rightFoot")
    )
      continue;
    if (height && surface.kind !== "ground") continue;
    const elevation: number =
      surface.kind === "ground" ? (surface.height ?? 0) : 0;
    const ground: ((point: IAutoMovieVector3) => IAutoMovieVector3) | undefined =
      surface.kind === "ground" && surface.frame !== undefined
        ? AutoMovieEngineRigidTransform.prepareLocalPoint(
            prepareHumanGroundFrame(surface),
          )
        : undefined;
    // Slip is read in the support's frame: each anchor is kept in it.
    let heel: IAutoMovieVector3 | undefined;
    let ball: IAutoMovieVector3 | undefined;
    let toe: IAutoMovieVector3 | undefined;
    let point: IAutoMovieVector3 | undefined;
    const held: (
      bones: IAutoMovieResolvedBones,
    ) => AutoMovieMotionHumanAuditGround.IHeld =
      AutoMovieMotionHumanAuditGround.prepareHeld(
        body,
        part === "leftFoot" ? "left" : "right",
        window.contact.socket,
        ground === undefined ? undefined : (point): number => ground(point).y,
      );
    const frame: ((t: number) => IAutoMovieRigidTransform) | null =
      surface.kind === "ground" || motion.support === undefined
        ? null
        : motion.support(surface);
    const bonesAt: (t: number) => IAutoMovieResolvedBones =
      motion.bones(subject);
    for (const t of [
      window.start,
      ...times.filter(
        (time: number): boolean => time > window.start && time < window.end,
      ),
      ...(window.end > window.start ? [window.end] : []),
    ]) {
      const bones: IAutoMovieResolvedBones = bonesAt(t);
      const contact: AutoMovieMotionHumanAuditGround.IHeld =
        held(bones);
      const fixed: IAutoMovieVector3 | undefined = ground?.(contact.point);
      let value: number = Math.abs(fixed?.y ?? (contact.point.y - elevation));
      if (!height) {
        const carrier: IAutoMovieRigidTransform | null =
          frame === null ? null : frame(t);
        const local: IAutoMovieVector3 =
          carrier === null
            ? (fixed ?? contact.point)
            : AutoMovieEngineQuaternion.rotateVector(
                AutoMovieEngineQuaternion.inverse(carrier.rotation),
                AutoMovieEngineVector3.subtract(
                  contact.point,
                  carrier.position,
                ),
              );
        let anchor: IAutoMovieVector3;
        switch (contact.key) {
          case "heel":
            heel ??= local;
            anchor = heel;
            break;
          case "ball":
            ball ??= local;
            anchor = ball;
            break;
          case "toe":
            toe ??= local;
            anchor = toe;
            break;
          case "contact":
            point ??= local;
            anchor = point;
            break;
        }
        const stood: IAutoMovieVector3 =
          carrier === null
            ? anchor
            : AutoMovieEngineVector3.add(
                carrier.position,
                AutoMovieEngineQuaternion.rotateVector(
                  carrier.rotation,
                  anchor,
                ),
              );
        const measured: IAutoMovieVector3 = fixed ?? contact.point;
        value = Math.hypot(measured.x - stood.x, measured.z - stood.z);
      }
      if (value > worst.value)
        worst = { value, time: t, where: `${window.action} ${part}` };
    }
  }
  return worst;
}
