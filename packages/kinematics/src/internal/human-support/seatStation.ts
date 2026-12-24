import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResolvedBones,
  IAutoMovieMotionHumanSeated as Seated,
} from "@automovie/interface";

import type { IRetainedProps } from "../performance/retainedProps";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { ISupportInput } from "./ISupportInput";

/** IAutoMovieMotionHumanSeated measures depth from the front edge, not the hip. */
export function seatStation(
  seat: Seated.ISeat,
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  station?: (id: string, site?: string) => Frame | undefined,
  retained?: IRetainedProps,
  entry?: number,
): ReturnType<ISupportInput["station"]> {
  const { carrier, point, at, yaw } = seat;
  const affordances = carrier === undefined ? undefined :
    (retained?.actorAffordances?.get(carrier) ?? retained?.participants?.get(carrier)?.affordances);
  const choices = affordances?.filter(
    (item) => item.kind === "seat" && (point === undefined || item.id === point),
  );
  if (choices && choices.length !== 1) return undefined;
  const selected = choices?.[0];
  const name = selected?.id ?? point;
  let surface = carrier !== undefined && name !== undefined
    ? station?.(carrier, name)
    : undefined;
  if (
    !surface &&
    carrier !== undefined &&
    name !== undefined &&
    retained &&
    !retained.drives?.has(carrier)
  ) {
    const prop = retained.declarations.find((item) => item.id === carrier);
    const local = prop && !prop.held && !prop.worn && !prop.mounted && !prop.mate &&
      !prop.tracks?.length && !prop.soft && !prop.softSpan
      ? retained.sites.get(carrier)?.get(name) : undefined;
    if (prop && local) surface = Rigid.prepareCompose(prop.frame)(local);
  }
  const live = !surface && carrier !== undefined && name !== undefined && retained?.carrier && entry !== undefined
    ? (second: number, left: boolean) =>
        retained.carrier!(carrier, name, {
          filmSecond: second,
          side: left ? "left" : "right",
        })
    : undefined;
  if (live) surface = live(entry!, false);
  if (carrier !== undefined ? !surface : point !== undefined) return undefined;
  const position = at ?? surface?.position;
  const rotation = yaw === undefined
    ? surface?.rotation
    : Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw);
  if (
    !position ||
    !rotation ||
    seat.pitch ||
    seat.roll ||
    rotation.x ||
    rotation.z
  )
    return undefined;
  const socket = rigSite(rig, bones, "seat");
  const hip = bones[Index.leftUpperLeg], knee = bones[Index.leftLowerLeg];
  if (!socket || !hip || !knee) return undefined;
  const thigh = V.distance(hip.worldPosition, knee.worldPosition);
  // Leave the knee 50 mm beyond the edge and the socket at least 20 mm
  // in front of the back, as specified by the seat contract.
  const depth = seat.depth ?? selected?.depth ?? Infinity;
  const setback = Math.min(
    thigh - 0.05 + hip.worldPosition.z - socket.position.z,
    depth - 0.02,
  );
  if (!(setback > 0 && Number.isFinite(setback))) return undefined;
  const frame = {
    rotation,
    position: Rigid.preparePoint({ rotation, position })({
      x: 0,
      y: 0,
      z: -setback,
    }),
  };
  if (!Number.isFinite(V.length(frame.position))) return undefined;
  // Carry the material point in the seat frame across the transition to
  // live motion. Pinocchio b4a22836a550 frames.hxx:29-34 and unittest/frames.cpp:79-88.
  const bone = rig.sites.get("seat")?.bone;
  const material = surface && bone
    ? {
        bone,
        point: Rigid.prepareLocalPoint(surface)(frame.position),
        normal: { x: 0, y: 1, z: 0 },
        clearance: 0,
      }
    : undefined;
  const offset = live && surface && Rigid.prepareRelative(surface)(frame);
  const carried = live && offset
    ? (second: number, left: boolean) =>
        Rigid.prepareCompose(live(second, left)!)(offset)
    : undefined;
  return {
    frame,
    seat: selected,
    material,
    carried,
    support: carrier === undefined
      ? { kind: "ground", frame }
      : { kind: "prop", subject: carrier, point: name },
  };
}
