import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { rigsOf } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import { humanSignature } from "./humanSignature";
import { soleContact } from "./soleContact";

export function readSupport(
  reader: Reader,
  sample: Reader.ISample,
  signature: ReturnType<typeof humanSignature>,
  contact: Reader.IContact,
) {
  const { support, socket, part, material } = contact;
  const side = part === "leftFoot" ? "Left" : "Right";
  let frame: Frame | undefined;
  if (support.kind === "ground")
    frame =
      support.frame ?? { position: { x: 0, y: support.height ?? 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  else if (support.kind === "prop") {
    const result = sampleProp(
      reader,
      sample,
      { filmSecond: sample.filmSecond },
      support.subject,
      support.point,
    );
    if (result && "rotation" in result) frame = result;
  } else {
    let other: Reader.ISubject | undefined;
    for (let i = 0; i < sample.performers.length; ++i) {
      if (sample.performers[i]!.id === support.subject) {
        other = sample.performers[i]!;
        break;
      }
    }
    if (!other) return null;
    const peer = humanSignature(other, rigsOf(reader)?.get(other.id));
    frame =
      support.bone ? peer.joints.get(support.bone) : peer.site(support.region!);
  }
  if (!frame) return null;
  const local = Rigid.prepareLocalPoint(frame);
  let point: Vector | undefined;
  let anchor: string = part;
  if (contact.region) point = signature.site(contact.region)?.position;
  else if (
    contact.kind === "grip" &&
    (part === "leftHand" ||
    part === "rightHand")
  )
    point =
      signature.site(part === "leftHand" ? "gripLeft" : "gripRight")?.position;
  else if (part === "leftFoot" || part === "rightFoot") {
    if (
      socket === undefined ||
      typeof socket === "string" ||
      socket.type === "named"
    ) {
      const choice = soleContact(
        signature,
        side,
        typeof socket === "string" ? socket : socket?.name,
        local,
      );
      point = choice?.point;
      if (choice) anchor = choice.socket;
    } else {
      const ankle = signature.joints.get(part);
      if (ankle) {
        const localPoint = socket.type === "point" ? socket.point : socket;
        point =
          V.add(ankle.position, Q.rotateVector(ankle.rotation, localPoint));
      }
    }
  } else point = signature.site(part)?.position;
  let patch: Vector[];
  if (material?.patch?.length) {
    const world = Rigid.preparePoint(frame);
    patch = new Array<Vector>(material.patch.length);
    for (let i = 0; i < material.patch.length; ++i)
      patch[i] = world(material.patch[i]!);
  } else if (material) {
    patch =
      [V.add(frame.position, Q.rotateVector(frame.rotation, material.point))];
  } else if (support.kind === "ground" && support.point) {
    patch =
      [V.add(frame.position, Q.rotateVector(frame.rotation, support.point))];
  } else {
    patch = point ? [point] : [];
  }
  if (!material && !(support.kind === "ground" && support.point) &&
      (contact.kind === "plant" || contact.kind === "pivot") &&
      (part === "leftFoot" ||
        part === "rightFoot") && !frame.rotation.x && !frame.rotation.z) {
    const sockets = signature.sockets(side);
    if (sockets) {
      const sole = [...sockets, ...signature.foot(side)];
      const floorY = frame.position.y;
      let projected: Vector[] | undefined;
      for (let i = 0; i < sole.length; ++i) {
        const p = sole[i]!;
        if (Math.abs(p.y - floorY) <= FOOT_BEARING) {
          (projected ??= []).push({ x: p.x, y: floorY, z: p.z });
        }
      }
      if (projected) patch = projected;
    }
  }
  return { frame, point, anchor, local: point && local(point), patch };
}
