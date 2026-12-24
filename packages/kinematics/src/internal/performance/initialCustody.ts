import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "./retainedProps";
import type { Rigs } from "./retainedRigs";
import { wearerSeat } from "./wearerSeat";

/** Bind every rigid attachment once, in carrier coordinates, without sampling a film grid. */
export function initialCustody(
  props: IRetainedProps,
  rigs: Rigs,
  interval: Reader["interval"],
): IAutoMovieResult<Reader.ICustody[], IAutoMovieCompilerFinding, null> {
  const custody: Reader.ICustody[] = [];
  const occupied = new Map<string, Set<string>>();
  for (
    const [index, { id, held, worn, mounted, mate }] of
    props.declarations.entries()
  ) {
    if (held) {
      const carrier = held.subject;
      const site = held.side === "left" ? "gripLeft" : "gripRight";
      const grip = rigs.get(carrier)?.sites.get(site);
      const handle = props.sites.get(id)?.get(held.site);
      if (!grip || !handle) return motionFailure("motion.prop", "reference", id,
        "a measured hand and an oriented prop affordance", "A grip requires both frames.", ["props", index, "held"]);
      const hands = occupied.get(carrier) ?? new Set<string>();
      if (hands.has(site)) return motionFailure("motion.prop", "conflict", id, "a free hand",
        "Two props occupy the same hand.", ["props", index, "held", "side"]);
      hands.add(site);
      occupied.set(carrier, hands);
      custody.push({
        interval,
        prop: id,
        carrier,
        site,
        bone: grip.bone,
        moving: false,
        frame: Rigid.inverse(handle),
      });
    } else if (worn) {
      if (!rigs.get(worn.subject)?.parents.has(worn.bone)) return motionFailure("motion.prop", "reference",
        worn.bone, "a reachable carrier bone", "The worn prop has no carrier.", ["props", index, "worn"]);
      custody.push({
        interval,
        prop: id,
        carrier: worn.subject,
        site: worn.bone,
        bone: worn.bone,
        moving: false,
        frame: worn.offset,
      });
    } else if (mounted) {
      if (!props.sites.get(mounted.prop)?.has(mounted.point)) return motionFailure("motion.prop", "reference",
        mounted.point, "an oriented mount", "The prop mount is missing.", ["props", index, "mounted"]);
      custody.push({
        interval,
        prop: id,
        carrier: mounted.prop,
        site: mounted.point,
        bone: null,
        moving: false,
        frame: mounted.offset,
      });
    } else if (mate?.type === "hip" || mate?.type === "segment") {
      const bone = mate.type === "hip" ? "hips" : mate.bone;
      const rig = rigs.get(mate.wearer);
      const frame = rig?.parents.has(bone) && wearerSeat(rig, mate);
      if (!frame) return motionFailure("motion.prop", "parameter", id,
        "a measured carrier and valid seat", "Cannot place this piece on the wearer.", ["props", index, "mate"]);
      custody.push({
        interval,
        prop: id,
        carrier: mate.wearer,
        site: bone,
        bone,
        moving: false,
        frame,
      });
    } else if (mate?.type === "contact") {
      const region = rigs.get(mate.wearer)?.sites.get(mate.region);
      const socket = props.sites.get(id)?.get(mate.site);
      if (!region || region.bone !== mate.bone || !socket) return motionFailure("motion.prop", "reference",
        mate.site, "opposing material frames on the named carriers", "Missing mate frame.", ["props", index, "mate"]);
      const normal = Q.rotateVector(region.frame.rotation, {
        x: 0,
        y: -1,
        z: 0,
      });
      const tangent = Q.rotateVector(
        mate.offset.rotation,
        Q.rotateVector(socket.rotation, { x: 1, y: 0, z: 0 }),
      );
      if (!(V.length(V.cross(normal, tangent)) >
        0)) return motionFailure("motion.prop", "parameter", id,
        "a transverse site direction", "The requested tangent is singular.", ["props", index, "mate", "offset"]);
      const frame = Rigid.prepareParent(socket)({
        position: V.add(region.frame.position, mate.offset.position),
        rotation: Rotation.aimPlane(
          { x: 0, y: 1, z: 0 },
          { x: 1, y: 0, z: 0 },
          normal,
          tangent,
          0,
        ),
      });
      custody.push({
        interval,
        prop: id,
        carrier: mate.wearer,
        site: mate.bone,
        bone: mate.bone,
        moving: false,
        frame,
      });
    }
  }
  const parents = new Map(custody.map((row) => [row.prop, row.carrier]));
  for (const prop of props.declarations)
    if (prop.mate?.type === "socket") parents.set(prop.id, prop.mate.carrier);
  const done = new Set<string>();
  for (const id of parents.keys()) {
    const path = new Set<string>();
    let next: string | undefined = id;
    while (next !== undefined && !done.has(next)) {
      if (path.has(next)) return motionFailure("motion.prop", "conflict", next,
        "an acyclic carrier chain", "The attachment cycle has no world frame.");
      path.add(next);
      next = parents.get(next);
    }
    for (const key of path) done.add(key);
  }
  return { success: true, value: custody };
}
