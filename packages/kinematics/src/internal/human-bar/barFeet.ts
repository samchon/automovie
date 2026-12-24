import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBones as Bones,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { rideMeets } from "../human-ride/rideMeets";
import { supportSocket } from "../human-support/supportSocket";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";

export function barFeet(
  row: Reader.IAction,
  rig: IRig,
  bones: Bones,
  floor: Frame,
  start: number,
  end: number,
  prior: readonly Reader.IContact[],
  contacts: Reader.IContact[],
  footfalls: Reader.IFootfall[],
): Result<null, Finding, null> {
  const { performer, action, occurrence, interval } = row;
  const landing: boolean = start > interval.start;
  if (start > interval.end) return { success: true, value: null };
  const world = Rigid.prepareCompose(floor);
  const plane: Frame = { position: floor.position, rotation: Q.identity() };
  const incoming = landing ? [] : prior.filter((c) =>
    c.performer === performer && c.start < start && start <= c.end && c.kind !== "strike");
  if (incoming.length && (incoming.length !== 2 || incoming.some((c) =>
      c.kind !== "plant" || c.support.kind !== "ground" || c.end !== start)))
    return motionFailure("motion.bar", "support", action, "two entering ground plants",
      "A different support still bears the performer.");
  for (const side of ["left", "right"] as const) {
    const part = `${side}Foot` as const;
    const name: string = side === "left" ? "soleLeft" : "soleRight";
    const sole = rigSite(rig, bones, name);
    const socket = supportSocket(rig, bones, part, name);
    const existing = incoming.find((c) => c.part === part);
    const support = existing?.support ??
      { kind: "ground" as const, height: floor.position.y };
    if (
      !socket ||
      !sole ||
      support.kind !== "ground" ||
      (incoming.length &&
      !existing)
    )
      return motionFailure("motion.bar", "reference", name, "a measured sole and its support",
        "The standing transfer has no matching foot.");
    const target: Frame = support.frame ??
      { ...plane, position: { x: 0, y: support.height ?? 0, z: 0 } };
    const actual: Frame = world(sole);
    const point = support.point && Rigid.preparePoint(target)(support.point);
    if (
      !rideMeets(actual, plane, true) ||
      !rideMeets(actual, point ? { ...target, position: point } : target, !point)
    )
      return motionFailure("motion.bar", "support", name, "a flat planted sole",
        "The displayed foot misses its ground plane.");
    contacts.push({
      performer,
      action,
      part,
      kind: "plant",
      counterpart: null,
      support,
      start,
      end: Math.min(interval.end, end),
      load: 1 / 2,
      socket: { type: "point", point: socket.position },
    });
    if (landing) footfalls.push({
      id: JSON.stringify([performer, action, occurrence.path, occurrence.iterations, "bar", part, start]),
      performer, foot: part, filmSecond: start, point: actual.position, velocity: { x: 0, y: 0, z: 0 },
    });
  }
  return { success: true, value: null };
}
