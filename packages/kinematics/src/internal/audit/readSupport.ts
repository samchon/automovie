import {
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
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
    frame = support.frame ?? { position: { x: 0, y: support.height ?? 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  else if (support.kind === "prop") {
    const result = sampleProp(reader, sample, { filmSecond: sample.filmSecond }, support.subject, support.point);
    if (result && "rotation" in result) frame = result;
  } else {
    const other = sample.performers.find((s) => s.id === support.subject);
    if (!other) return null;
    const peer = humanSignature(other, rigsOf(reader)?.get(other.id));
    frame = support.bone ? peer.joints.get(support.bone) : peer.site(support.region!);
  }
  if (!frame) return null;
  const local = Rigid.prepareLocalPoint(frame);
  let point: Vector | undefined;
  let anchor: string = part;
  if (contact.region) point = signature.site(contact.region)?.position;
  else if (contact.kind === "grip" && (part === "leftHand" || part === "rightHand"))
    point = signature.site(part === "leftHand" ? "gripLeft" : "gripRight")?.position;
  else if (part === "leftFoot" || part === "rightFoot") {
    if (socket === undefined || typeof socket === "string" || socket.type === "named") {
      const choice = soleContact(signature, side, typeof socket === "string" ? socket : socket?.name, local);
      point = choice?.point;
      if (choice) anchor = choice.socket;
    } else {
      const ankle = signature.joints.get(part);
      if (ankle) point = Rigid.preparePoint(ankle)(socket.type === "point" ? socket.point : socket);
    }
  } else point = signature.site(part)?.position;
  const world = Rigid.preparePoint(frame);
  let patch = material?.patch?.length ? material.patch.map(world) :
    material ? [world(material.point)] : support.kind === "ground" && support.point ? [world(support.point)] :
    point ? [point] : [];
  if (!material && !(support.kind === "ground" && support.point) &&
      (contact.kind === "plant" || contact.kind === "pivot") &&
      (part === "leftFoot" || part === "rightFoot") && !frame.rotation.x && !frame.rotation.z) {
    const sole = signature.sockets(side);
    const bearing = sole?.filter((p) => Math.abs(p.y - frame.position.y) <= FOOT_BEARING);
    if (bearing?.length) patch = bearing.map((p) => ({ ...p, y: frame.position.y }));
  }
  return { frame, point, anchor, local: point && local(point), patch };
}
