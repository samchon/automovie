import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { resolveFrame } from "../human-action/resolveFrame";
import type { IAerialInput } from "../human-aerial/IAerialInput";
import { gripRotation } from "../human-hanging/gripRotation";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { barSite } from "./barSite";

export interface IBarGrip {
  readonly side: Side;
  readonly site: string;
  readonly subject: string;
  readonly point: string;
  readonly fixed: Frame;
  readonly target: Frame;
  readonly wrist: Frame;
  readonly socket: Frame;
}

export function barGrips(
  performer: string,
  hands: readonly Base.ISupportContact<string>[],
  rig: IRig,
  root: Frame,
  station?: IAerialInput["station"],
): Result<IBarGrip[], Finding, null> {
  const grips: IBarGrip[] = [];
  for (const side of ["left", "right"] as const) {
    const contact = hands.find((c) => c.effector.type === "hand" && c.effector.side === side);
    const source = contact && barSite(contact);
    const target = contact?.target;
    if (!source?.entity || source.entity === performer || !target || "kind" in target || target.type === "seat")
      return motionFailure("motion.bar", "reference", side, "a grip on a fixed external site",
        "Each hand must name its station on the bar.", ["props", "contacts"]);
    const { entity: subject, site: point } = source;
    const first = grips[0];
    const fixed = first?.subject === subject && first.point === point ? first.fixed : station?.(subject, point);
    const site: string = side === "left" ? "gripLeft" : "gripRight";
    const socket = rig.sites.get(site);
    if (!fixed || !socket || socket.bone !== `${side}Hand`)
      return motionFailure("motion.bar", "reference", site, "a measured hand socket and a stationary bar",
        "The grip has no fixed frame or measured carrier.", ["props", "contacts"]);
    const resolved = resolveFrame({ id: performer, root, frames: [], bones: null }, target,
      () => ({ success: true, value: fixed }));
    if (!resolved.success) return resolved;
    // Drake a09e1934 math/rigid_transform.h:760-769,809-817 and
    // math/test/rigid_transform_test.cc:449-514. Oppose the socket normal
    // while keeping the station's forward axis, then remove the socket.
    const goal: Frame = {
      position: resolved.value.position,
      rotation: gripRotation(resolved.value),
    };
    const wrist: Frame = Rigid.prepareParent(socket.frame)(goal);
    if (!(V.length(wrist.position) <= Number.MAX_VALUE) ||
        (first && !(V.distance(first.target.position, resolved.value.position) > 0)))
      return motionFailure("motion.bar", "support", site, "two distinct grip centres",
        "The hand stations coincide or the wrist cannot be represented.", ["props", "contacts"]);
    grips.push({ side, subject, point, fixed, site, socket: socket.frame, wrist, target: goal });
  }
  return { success: true, value: grips };
}
