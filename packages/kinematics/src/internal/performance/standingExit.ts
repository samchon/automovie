import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "./IPerformanceCall";
import { rigSite } from "./retainedRigs";

/** Project only the terminal upright double plant needed by the next route. */
export function standingExit(
  action: IHumanAction,
  call: IPerformanceCall,
): Frame | undefined {
  const { row, parts, standingEntry } = action;
  if (!standingEntry || (row.exitBase !== "standing" &&
    row.exitBase !== "leaning") ||
      row.instants.find((a) => a.name === "end")?.filmSecond !== row.interval.end) return;
  if (parts.some((p) => p.type === "standUp")) return standingEntry;
  const support = parts.find((p) => p.type === "support");
  if (support?.type !== "support") return;
  const { keys, contacts, stances } = support.props;
  const key = keys?.at(-1);
  if (!key || key.facing) return;
  let yaw = 0, roll = 0;
  if (key.posture !== "entered") {
    if ("joints" in key.posture) {
      if (("within" in key.posture && key.posture.within !== undefined) ||
          ("upright" in key.posture && key.posture.upright)) return;
      const y = key.posture.yaw ?? 0, r = key.posture.roll ?? 0;
      if (typeof y !== "number" || typeof r !== "number") return;
      yaw = y;
      roll = r;
    } else {
      yaw = key.posture.trunk?.yaw ?? 0;
      roll = key.posture.trunk?.roll ?? 0;
    }
  }
  if (key.mirrored) {
    yaw = -yaw;
    roll = -roll;
  }
  if (roll !== 0) return;
  const terminal = stances?.at(-1)?.contacts ??
    contacts?.filter((c) => !c.end || c.end === "end");
  const final = terminal?.filter((c) => c.effector.type === "foot");
  if (final?.length !== 2 || !["left", "right"].every((side) => final.some((
    { effector },
  ) =>
    effector.type === "foot" && effector.side === side && (!effector.point || effector.point === "sole")))) return;
  const rotation = yaw % 360 === 0
    ? standingEntry.rotation
    : Q.multiply(
        standingEntry.rotation,
        Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw),
      );
  // Returning a lifted foot to its own entered sole and retaining the
  // opposite plant is an identity translation. No new FK is needed.
  if (final.every(({ effector, target }) => !target ||
      (effector.type === "foot" && "type" in target && target.type === "site" &&
        (target.entity ?? row.performer) === row.performer &&
        target.site === (effector.side === "left" ? "soleLeft" : "soleRight"))))
    return rotation === standingEntry.rotation ? standingEntry : { position: standingEntry.position, rotation };
  const entry = call.bar?.();
  const bones = entry?.bones;
  if (!entry || !bones) return;
  const actor = { id: row.performer, root: standingEntry, bones, frames: [] };
  const measures = new Map(
    call.facts?.measures.filter((m) => m.actor === actor.id).map((m) => [
      m.name,
      m.value,
    ]),
  );
  const rigs = new Map([[actor.id, { ...entry.rig, measures }]]);
  let sum = { x: 0, y: 0, z: 0 };
  for (const { effector, target } of final) {
    if (
      effector.type !== "foot" ||
      !target ||
      "kind" in target ||
      target.type === "seat"
    )
      return;
    const sole = rigSite(
      entry.rig,
      bones,
      effector.side === "left" ? "soleLeft" : "soleRight",
    );
    if (!sole) return;
    const placed = resolveFrame(actor, target, (id, site) => {
      if (id === actor.id && site) {
        const local = rigSite(entry.rig, bones, site);
        if (local) return { success: true, value: {
          position: V.add(standingEntry.position, Q.rotateVector(standingEntry.rotation, local.position)),
          rotation: Q.multiply(standingEntry.rotation, local.rotation),
        } };
      }
      const found = call.facts?.stations.find((s) => s.id === id && s.site === site);
      return found ? { success: true, value: found.frame } :
        motionFailure("motion.travel", "reference", id, "a fixed station", "The landing surface is not fixed.");
    }, rigs, { depthAt: (id, site) => call.facts?.stations.find((s) => s.id === id && s.site === site)?.depth });
    if (!placed.success) return;
    // The placed sole defines the ground plane. The standing frame is
    // already grounded, so FK roundoff in a rest sole cannot move it.
    const offset = Q.rotateVector(rotation, sole.position);
    sum = V.add(sum, V.subtract(placed.value.position, { ...offset, y: 0 }));
  }
  // The same least-squares translation as prepareBearings at the final knot.
  return { position: V.scale(sum, 0.5), rotation };
}
