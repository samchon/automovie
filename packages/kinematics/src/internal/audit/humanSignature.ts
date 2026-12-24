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

import type { IRig } from "../performance/retainedRigs";
import { worldJoints } from "./worldJoints";

export function humanSignature(
  subject: Reader.ISubject,
  rig?: IRig,
  joints = worldJoints(subject),
) {
  function point(bone: string): Vector | undefined {
    return joints.get(bone)?.position;
  }
  function site(name: string): Frame | undefined {
    const frames = subject.frames;
    for (let i = 0; i < frames.length; ++i) {
      const f = frames[i]!;
      if (f.type === "site" && f.path.length === 1 && f.path[0] === name)
        return { position: f.world.translation, rotation: f.world.rotation };
    }
    const binding = rig?.sites.get(name);
    const carrier = binding && joints.get(binding.bone);
    return carrier && binding
      ? Rigid.prepareCompose(carrier)(binding.frame)
      : undefined;
  }
  const soles: Partial<Record<"Left" | "Right", Vector[] | null>> = {};
  function sockets(side: "Left" | "Right") {
    const known = soles[side];
    if (known !== undefined) return known;
    const heel = site("heel" + side);
    const ball = site("ball" + side);
    const toe = site("toe" + side);
    const points = heel && ball && toe
      ? [heel.position, ball.position, toe.position]
      : null;
    soles[side] = points;
    return points;
  }
  /** The vertices of the foot itself, which give its sole the breadth the sockets on its midline lack. */
  function foot(side: "Left" | "Right"): Vector[] {
    const bone = side === "Left" ? "leftFoot" : "rightFoot";
    const carrier = joints.get(bone);
    const segment = (rig?.segments ?? rig?.geometry ?? rig?.profile)?.segments.find(
      (item) => item.bone === bone,
    );
    if (!carrier || !segment) return [];
    const world = Rigid.prepareCompose(carrier);
    return segment.shapes.flatMap((shape) =>
      shape.kind === "hull"
        ? shape.points.map(Rigid.preparePoint(world(shape.transform)))
        : [],
    );
  }
  function flexion(a: string, b: string, c: string): number | null {
    const first = point(a), middle = point(b), last = point(c);
    if (!first || !middle || !last) return null;
    const u = V.subtract(middle, first), v = V.subtract(last, middle);
    return V.length(u) && V.length(v) ? V.angleBetween(u, v) / Q.DEG2RAD : null;
  }
  function trunk(yaw: number): number | null {
    const l = point("leftUpperArm"), r = point("rightUpperArm");
    const a = point("leftUpperLeg"), b = point("rightUpperLeg");
    if (!l || !r || !a || !b) return null;
    const d = V.subtract(V.add(l, r), V.add(a, b));
    const angle = yaw * Q.DEG2RAD;
    const forward = d.x * Math.sin(angle) + d.z * Math.cos(angle);
    return forward || d.y ? Math.atan2(forward, d.y) / Q.DEG2RAD : null;
  }
  function pitch(): number | null {
    const head = joints.get("head");
    if (!head) return null;
    const facing = Q.rotateVector(head.rotation, { x: 0, y: 0, z: 1 });
    return Math.atan2(-facing.y, Math.hypot(facing.x, facing.z)) / Q.DEG2RAD;
  }
  // Pinocchio b4a22836 include/pinocchio/src/algorithm/center-of-mass.hxx:146-199,
  // unittest/com.cpp:34-66. The reader already places every segment in world space.
  function centre(): Vector | null {
    const profile = rig?.segments ?? rig?.profile;
    if (!profile || !profile.segments.length) return null;
    const segments = profile.segments;
    let sx = 0, sy = 0, sz = 0;
    for (let i = 0; i < segments.length; ++i) {
      const segment = segments[i]!;
      const frame = joints.get(segment.bone);
      if (!frame) return null;
      const rotated = Q.rotateVector(frame.rotation, segment.centerOfMass);
      sx += (frame.position.x + rotated.x) * segment.mass;
      sy += (frame.position.y + rotated.y) * segment.mass;
      sz += (frame.position.z + rotated.z) * segment.mass;
    }
    const invMass = 1 / profile.mass;
    return { x: sx * invMass, y: sy * invMass, z: sz * invMass };
  }
  return { joints, point, site, sockets, foot, flexion, trunk, pitch, centre };
}
