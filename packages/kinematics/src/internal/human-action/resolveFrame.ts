import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";
import { type Rigs, rigSite } from "../performance/retainedRigs";

type Result = IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;

const up = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: 1 };
const yaw = Q.prepareAxisAngle(up);
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });

function joint(actor: Pick<Reader.ISubject, "id" | "root" | "bones" | "frames">, name: Bone): Vector | undefined {
  const local = actor.bones?.[Index[name]];
  if (local) return Rigid.preparePoint(actor.root)(local.worldPosition);
  return actor.frames.find((row) => row.type === "joint" &&
    row.path.length === 1 && row.path[0] === name)?.world.translation;
}

function extended(actor: Pick<Reader.ISubject, "id" | "root" | "bones" | "frames">, line: Frame, target: Extract<Target, { type: "extended" }>): Result {
  const { share, side, limb } = target;
  if (!(share > 0 && share <= 1)) return motionFailure("motion.frame", "range", share,
    "a positive limb share at most one", "The requested reach share is invalid.");
  const a = joint(actor, limb === "arm" ? `${side}UpperArm` : `${side}UpperLeg`);
  const b = joint(actor, limb === "arm" ? `${side}LowerArm` : `${side}LowerLeg`);
  const c = joint(actor, limb === "arm" ? `${side}Hand` : `${side}Foot`);
  if (!a || !b || !c) return motionFailure("motion.frame", "reference", actor.id,
    "all three retained limb joints", "A measured reach requires the proximal, middle and distal joint.");
  const radius = share * (V.distance(a, b) + V.distance(b, c));
  // three.js 7817146 src/math/Ray.js:312-335. Project before squaring to
  // avoid subtracting two large squared distances on a nearly axial ray.
  const direction = Q.rotateVector(line.rotation, { x: 0, y: 0, z: 1 });
  const delta = V.subtract(a, line.position);
  const along = V.dot(delta, direction);
  const normal = V.subtract(delta, V.scale(direction, along));
  const half = Math.sqrt(radius * radius - V.dot(normal, normal));
  const distance = along < half ? along + half : along - half;
  if (!(radius > 0 && distance >= 0 && Number.isFinite(distance))) return motionFailure("motion.frame",
    "reach", actor.id, "a forward intersection with the measured limb reach",
    "No point on the forward ray lies at the requested distance.");
  return { success: true, value: {
    position: V.add(line.position, V.scale(direction, distance)), rotation: { ...line.rotation },
  } };
}

export function resolveFrame(
  actor: Pick<Reader.ISubject, "id" | "root" | "bones" | "frames">,
  target: Target,
  locate: (id: string, name?: string) => Result,
  rigs?: Rigs,
  props?: Partial<IRetainedProps> & {
    depthAt?: (id: string, site: string) => number | undefined;
  },
  against?: (target: Extract<Target, { type: "against" }>) => Result,
): Result {
  switch (target.type) {
    case "aimed": {
      const at = resolveFrame(actor, target.at, locate, rigs, props, against);
      if (!at.success) return at;
      const toward = resolveFrame(actor, target.toward, locate, rigs, props, against);
      if (!toward.success) return toward;
      const roll = target.roll === target.at ? at : resolveFrame(actor, target.roll, locate, rigs, props, against);
      if (!roll.success) return roll;
      const line = V.subtract(toward.value.position, at.value.position);
      const length = Math.hypot(line.x, line.y, line.z);
      if (!(length > 0 && Number.isFinite(length))) return motionFailure("motion.frame", "range", actor.id,
        "two distinct finite points", "The aim direction is unresolved.", ["toward"]);
      const direction = { x: line.x / length, y: line.y / length, z: line.z / length };
      const guide = Q.rotateVector(roll.value.rotation, forward);
      if (!(V.length(V.cross(direction, guide)) > Math.sin(Tolerance.FILM_REFINEMENT_ANGLE * Q.DEG2RAD)))
        return motionFailure("motion.frame", "range", actor.id, "a transverse roll guide",
          "The guide is indistinguishable from the aim line.", ["roll"]);
      return { success: true, value: {
        position: at.value.position, rotation: Rotation.aimPlane(up, forward, direction, guide, 0),
      } };
    }
    case "between": {
      const { share = 0.5, axes = "a" } = target;
      if (!(share >= 0 && share <= 1)) return motionFailure("motion.frame", "range", share,
        "a share in [0,1]", "The point lies outside the declared segment.");
      const a = resolveFrame(actor, target.a, locate, rigs, props, against);
      if (!a.success) return a;
      const b = resolveFrame(actor, target.b, locate, rigs, props, against);
      if (!b.success) return b;
      let rotation = axes === "world" ? Q.identity() : axes === "b" ? b.value.rotation : a.value.rotation;
      if (axes === "root") {
        const line = Q.rotateVector(actor.root.rotation, forward);
        if (!(Math.hypot(line.x, line.z) > 0)) return motionFailure("motion.frame", "range", actor.id,
          "a horizontal heading", "The performer has no heading on the floor.");
        rotation = yaw(V.heading(line));
      }
      return { success: true, value: {
        position: V.prepareLerp(a.value.position, b.value.position)(share), rotation: { ...rotation },
      } };
    }
    case "place": {
      if (!target.side || (target.entity && target.entity !== actor.id)) break;
      const side = target.side;
      if (target.name === "shoulder") {
        const position = joint(actor, `${side}UpperArm`);
        const chest = actor.bones?.[Index.chest];
        if (!position || !chest) return motionFailure("motion.frame", "reference", actor.id,
          "the shoulder and chest", "The trunk-relative shoulder has no displayed frame.");
        return { success: true, value: { position, rotation: Q.multiply(actor.root.rotation, chest.worldRotation) } };
      }
      if (target.name === "hang" && target.limb !== "leg") {
        const rig = rigs?.get(actor.id);
        const gripName = side === "left" ? "gripLeft" : "gripRight";
        const shoulderBone = actor.bones?.[Index[`${side}Shoulder`]] ?? actor.bones?.[Index.chest];
        if (!rig?.resolve || !rig.skeleton || !shoulderBone) break;
        const restBones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] });
        const restParent = restBones[Index[`${side}Shoulder`]] ?? restBones[Index.chest];
        const restGrip = rigSite(rig, restBones, gripName);
        if (!restParent || !restGrip) return motionFailure("motion.frame", "reference", gripName,
          "a measured hanging grip socket", "The hanging arm place has no retained grip site.");
        const rel = Rigid.prepareRelative(Rigid.bone(restParent))(restGrip);
        return { success: true, value: Rigid.prepareCompose(actor.root)(
          Rigid.prepareCompose(Rigid.bone(shoulderBone))(rel)) };
      }
      if (target.name === "clasp") {
        const rig = rigs?.get(actor.id);
        const chest = actor.bones?.[Index.chest];
        const hips = actor.bones?.[Index.hips];
        const sternum = locate(actor.id, "sternum");
        const handBreadth = rig?.measures?.get("handBreadth");
        if (!chest || !hips || !sternum.success || !handBreadth) return motionFailure("motion.frame", "reference",
          actor.id, "measured chest, sternum, hips and hand breadth", "The front clasp place has no measured trunk frame.");
        const world = Rigid.preparePoint(actor.root);
        const trunkRot = Q.multiply(actor.root.rotation, chest.worldRotation);
        const trunkUp = Q.rotateVector(trunkRot, up);
        const trunkFwd = Q.rotateVector(trunkRot, forward);
        const hipsPos = world(hips.worldPosition);
        const delta = V.subtract(sternum.value.position, hipsPos);
        const drop = 0.5 * V.dot(delta, trunkUp);
        // Forearms level ahead of upper arms hanging at the sides meet at the
        // midline by Pythagoras: z = sqrt(forearm^2 - (shoulderWidth / 2)^2).
        const lSh = joint(actor, "leftUpperArm"), rSh = joint(actor, "rightUpperArm");
        const lEl = joint(actor, "leftLowerArm"), lHa = joint(actor, "leftHand");
        const halfWidth = lSh && rSh ? 0.5 * V.distance(lSh, rSh) : 0;
        const forearm = lEl && lHa ? V.distance(lEl, lHa) : 0;
        const levelReach = forearm > halfWidth ? Math.sqrt(forearm * forearm - halfWidth * halfWidth) : 0;
        const shoulderMid = lSh && rSh ? V.prepareLerp(lSh, rSh)(0.5) : sternum.value.position;
        const sternFwd = V.dot(V.subtract(sternum.value.position, shoulderMid), trunkFwd);
        const ahead = Math.max(sternFwd + handBreadth, levelReach);
        const baseMid = V.addScaled(sternum.value.position, trunkUp, -drop);
        const center = V.addScaled(baseMid, trunkFwd, ahead - sternFwd);
        // Measure hand depth directly from the retained hand collider on this side.
        const handBone: Bone = `${side}Hand`;
        const palmName = side === "left" ? "palmLeft" : "palmRight";
        const handSeg = (rig?.geometry ?? rig?.segments ?? rig?.profile)?.segments.find((s) => s.bone === handBone);
        const palm = rig?.sites.get(palmName);
        let lo = Infinity, hi = -Infinity;
        if (handSeg && palm) {
          const toPalm = Rigid.prepareRelative(palm.frame);
          for (const shape of handSeg.shapes) {
            if (shape.kind === "hull") {
              const map = Rigid.preparePoint(shape.transform);
              for (const pt of shape.points) {
                const y = toPalm({ position: map(pt), rotation: Q.identity() }).position.y;
                if (y < lo) lo = y;
                if (y > hi) hi = y;
              }
            } else if (shape.kind === "capsule") {
              const map = Rigid.preparePoint(shape.transform);
              const a = toPalm({ position: map({ x: 0, y: -shape.halfLength, z: 0 }), rotation: Q.identity() }).position.y;
              const b = toPalm({ position: map({ x: 0, y: shape.halfLength, z: 0 }), rotation: Q.identity() }).position.y;
              lo = Math.min(lo, a - shape.radius, b - shape.radius);
              hi = Math.max(hi, a + shape.radius, b + shape.radius);
            }
          }
        }
        const handThick = hi - lo;
        if (!(handThick > 0 && Number.isFinite(handThick))) return motionFailure("motion.frame", "reference",
          actor.id, "measured hand geometry", "The front clasp place needs retained hand collider thickness.");
        const isRight = side === "right";
        const normal = isRight ? trunkUp : V.scale(trunkUp, -1);
        const position = V.addScaled(center, trunkUp, (isRight ? 0.5 : -0.5) * handThick);
        // Align the fingers along the natural medial approach from this side's shoulder.
        const shoulder = joint(actor, `${side}UpperArm`);
        const approach = shoulder ? V.subtract(position, shoulder) : trunkFwd;
        const proj = V.subtract(approach, V.scale(normal, V.dot(approach, normal)));
        const fwd = V.length(proj) > 1e-6 ? V.normalize(proj) : trunkFwd;
        return { success: true, value: { position, rotation: Rotation.aimPlane(up, forward, normal, fwd, 0) } };
      }
      if (target.name === "chinOnFists") {
        const rig = rigs?.get(actor.id);
        const chest = actor.bones?.[Index.chest];
        const chin = locate(actor.id, "chin");
        const handBreadth = rig?.measures?.get("handBreadth");
        if (!chest || !chin.success || !handBreadth) return motionFailure("motion.frame", "reference",
          actor.id, "measured chin, chest and hand breadth", "The chin-on-fists place has no measured head frame.");
        const trunkRot = Q.multiply(actor.root.rotation, chest.worldRotation);
        const trunkUp = Q.rotateVector(trunkRot, up);
        const trunkFwd = Q.rotateVector(trunkRot, forward);
        // Both fists support from underneath: -trunkUp opposes the top of each fist.
        const normal = V.scale(trunkUp, -1);
        const position = side === "right" ? chin.value.position : V.addScaled(chin.value.position, trunkUp, -handBreadth);
        // Align the fist tangent with the forearm rising from this side's shoulder.
        const shoulder = joint(actor, `${side}UpperArm`);
        const approach = shoulder ? V.subtract(position, shoulder) : trunkFwd;
        const proj = V.subtract(approach, V.scale(normal, V.dot(approach, normal)));
        const fwd = V.length(proj) > 1e-6 ? V.normalize(proj) : trunkFwd;
        return { success: true, value: { position, rotation: Rotation.aimPlane(up, forward, normal, fwd, 0) } };
      }
      break;
    }
    case "held":
    case "kept":
    case "meeting":
    case "mirror":
    case "ring":
    case "scattered":
    case "segment":
    case "station":
    case "string":
    case "surface":
    case "worn": break;
    case "surfacePatch": {
      const { of, placement } = target;
      if (placement.type === "offset") {
        if (!(Number.isFinite(placement.up) && Number.isFinite(placement.out)))
          return motionFailure("motion.frame", "range", target.type, "finite surface offsets",
            "The surface patch offset is not finite.");
        let centre: Result;
        if ("kind" in of && of.kind === "person") {
          if (of.tangent !== undefined) break;
          centre = locate(of.subject ?? actor.id, of.region);
        } else if ("type" in of) {
          centre = resolveFrame(actor, of, locate, rigs, props, against);
        } else break;
        if (!centre.success) return centre;
        if (placement.up === 0 && placement.out === 0) return centre;
        const { position, rotation } = centre.value;
        const normal = Q.rotateVector(rotation, up);
        const projected = V.subtract(up, V.scale(normal, V.dot(up, normal)));
        const vertical = V.length(projected) > 1e-9
          ? projected : V.subtract(forward, V.scale(normal, V.dot(forward, normal)));
        if (!(V.length(vertical) > 1e-9)) break;
        const axisUp = V.normalize(vertical);
        const axisOut = V.normalize(V.cross(axisUp, normal));
        return { success: true, value: {
          position: V.add(V.addScaled(position, axisUp, placement.up), V.scale(axisOut, placement.out)),
          rotation,
        } };
      }
      if (!("type" in of) || of.type !== "site" || placement.type !== "depth") break;
      const id = of.entity ?? actor.id;
      const depth = props?.depthAt?.(id, of.site) ??
        props?.participants?.get(id)?.affordances?.find((item) => item.id === of.site)?.depth;
      if (!(depth && depth > 0 && Number.isFinite(depth) && placement.share >= 0 && placement.share <= 1))
        return motionFailure("motion.frame", "range", of.site, "a bounded surface and depth share",
          "The patch needs a positive measured depth and a share between its edges.");
      const centre = resolveFrame(actor, of, locate, rigs, props, against);
      if (!centre.success) return centre;
      const from = resolveFrame(actor, placement.from, locate, rigs, props, against);
      if (!from.success) return from;
      const { position, rotation } = centre.value;
      const axis = Q.rotateVector(rotation, forward);
      const toward = V.dot(axis, V.subtract(from.value.position, position));
      if (!toward && placement.share !== 0.5)
        return motionFailure("motion.frame", "range", of.site, "a distinct near edge",
          "The entry lies midway between the two edges.");
      return { success: true, value: {
        position: V.addScaled(position, axis, Math.sign(toward) * (0.5 - placement.share) * depth), rotation,
      } };
    }
    case "within": {
      const { of } = target;
      const socket = resolveFrame(actor, of, locate, rigs, props, against);
      if (!socket.success) return socket;
      const depth = target.depth ?? (of.type === "site"
        ? props?.participants?.get(of.entity ?? actor.id)?.affordances?.find((site) => site.id === of.site)?.depth
        : undefined);
      if (depth === undefined || !(depth > 0 && Number.isFinite(depth)))
        return motionFailure("motion.frame", depth === undefined ? "reference" : "range", depth ?? null,
          "a positive socket depth in metres", "The insertion has no measured depth.", ["depth"]);
      return { success: true, value: {
        position: Rigid.preparePoint(socket.value)({ x: 0, y: -depth, z: 0 }),
        rotation: socket.value.rotation,
      } };
    }
    case "against":
      if (against) return against(target);
      break;
    case "world":
      return { success: true, value: structuredClone(target.transform) };
    case "centre": {
      const sphere = props?.spheres?.get(target.entity);
      if (!sphere) return motionFailure("motion.frame", "reference", target.entity,
        "one measured sphere", "This prop has no retained round collider.");
      const root = locate(target.entity);
      return root.success ? { success: true, value: {
        position: Rigid.preparePoint(root.value)(sphere.centre), rotation: { ...root.value.rotation },
      } } : root;
    }
    case "root":
      return target.entity && target.entity !== actor.id ? locate(target.entity)
        : { success: true, value: structuredClone(actor.root) };
    case "site":
      if (!target.along) return locate(target.entity ?? actor.id, target.site);
      break;
    case "link": return locate(target.entity ?? actor.id, target.link);
    case "proportional": {
      const base = resolveFrame(actor, target.of, locate, rigs, props, against);
      if (!base.success) return base;
      const { axes = "of", facing, yaw: turn = 0, pitch: tilt = 0 } = target;
      if (axes === "stance" || typeof turn !== "number" || typeof tilt !== "number") break;
      let basis = axes === "world" ? Q.identity() : base.value.rotation;
      if (target.toward || axes === "heading") {
        const aim = target.toward && resolveFrame(actor, target.toward, locate, rigs, props, against);
        if (aim && !aim.success) return aim;
        const line = aim ? V.subtract(aim.value.position, base.value.position) : Q.rotateVector(basis, forward);
        if (!(Math.hypot(line.x, line.z) > 0))
          return motionFailure("motion.frame", "range", actor.id, "a horizontal direction",
            "The heading cannot be read on the floor.");
        basis = yaw(V.heading(line));
      }
      const local = { x: 0, y: 0, z: 0 };
      for (const key of ["x", "y", "z"] as const) {
        const length = target[key];
        if (!length) continue;
        if (length.factor !== undefined)
          return motionFailure("motion.frame", "service", key, "a bound length",
            "This distance needs a prop radius or a resolved quantity.");
        let distance = length.metres ?? 0;
        for (const [id, amount] of Object.entries(length.radii ?? {})) {
          if (!amount) continue;
          const sphere = props?.spheres?.get(id);
          if (!sphere) return motionFailure("motion.frame", "reference", id,
            "one measured sphere", "The distance needs a round prop radius.");
          distance += amount * sphere.radius;
        }
        if (length.from) {
          const source = resolveFrame(actor, length.from, locate, rigs, props, against);
          if (!source.success) return source;
          distance += Q.rotateVector(Q.inverse(basis), V.subtract(source.value.position, base.value.position))[key];
        }
        if (length.shares) {
          const rig = rigs?.get(length.person ?? actor.id);
          for (const name of Object.keys(length.shares) as (keyof typeof length.shares)[]) {
            const share = length.shares[name];
            if (!share) continue;
            const measurement = rig?.measures?.get(name);
            if (measurement === undefined) return motionFailure("motion.frame", "reference", name,
              "a retained body measurement", "The proportional target lacks its selected dimension.");
            distance += share * measurement;
          }
        }
        local[key] = distance;
      }
      const position = V.add(base.value.position, Q.rotateVector(basis, local));
      if (facing) {
        if (!(V.length(V.cross(facing.z, facing.y)) > 0))
          return motionFailure("motion.frame", "range", actor.id, "two independent directions",
            "The two facing axes do not span a plane.");
        basis = Q.multiply(basis, facing.exact === "y"
          ? Rotation.aimPlane(up, forward, facing.y, facing.z, 0)
          : Rotation.aimPlane(forward, up, facing.z, facing.y, 0));
      }
      const rotation = Q.multiply(Q.multiply(basis, yaw(turn)), pitch(tilt));
      if (![...Object.values(position), ...Object.values(rotation)].every(Number.isFinite))
        return motionFailure("motion.frame", "range", actor.id, "a finite transform",
          "The requested frame exceeds the available numeric range.");
      return { success: true, value: { position, rotation } };
    }
    case "turn": {
      const from = resolveFrame(actor, target.from, locate, rigs, props, against);
      if (!from.success) return from;
      // A world offset from the same pivot needs no second site lookup.
      let axis: Vector;
      if (target.to.type === "offset" && target.to.of === target.from && target.to.axes === "world")
        axis = V.subtract(V.add(from.value.position, target.to.transform.position), from.value.position);
      else {
        const to = resolveFrame(actor, target.to, locate, rigs, props, against);
        if (!to.success) return to;
        axis = V.subtract(to.value.position, from.value.position);
      }
      const length = V.length(axis);
      if (!(length > 0 && Number.isFinite(length) && Number.isFinite(target.degrees)))
        return motionFailure("motion.frame", "range", actor.id, "a finite turn about a nonzero axis",
          "The pivot line or angle cannot define a rotation.");
      const base = target.of === target.from ? from : resolveFrame(actor, target.of, locate, rigs, props, against);
      if (!base.success || target.degrees === 0) return base;
      const turn = Q.prepareAxisAngle(axis)(target.degrees);
      const origin = from.value.position;
      const position = V.add(origin, Q.rotateVector(turn, V.subtract(base.value.position, origin)));
      const rotation = Q.multiply(turn, base.value.rotation);
      if (!Number.isFinite(V.length(position)) || !Object.values(rotation).every(Number.isFinite))
        return motionFailure("motion.frame", "range", actor.id, "a finite turned frame",
          "The pivoted frame exceeds the available numeric range.");
      return { success: true, value: { position, rotation } };
    }
    case "offset": {
      const base = resolveFrame(actor, target.of, locate, rigs, props, against);
      if (!base.success) return base;
      return { success: true, value: target.axes === "world" ? {
        position: V.add(base.value.position, target.transform.position),
        rotation: Q.multiply(target.transform.rotation, base.value.rotation),
      } : Rigid.prepareCompose(base.value)(target.transform) };
    }
    case "extended": {
      const line = resolveFrame(actor, target.of, locate, rigs, props, against);
      return line.success ? extended(actor, line.value, target) : line;
    }
  }
  return motionFailure("motion.frame", "service", target.type, "a supported material frame",
    "The requested frame requires a law that has not been bound.");
}
