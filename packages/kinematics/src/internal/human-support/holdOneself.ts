import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { segmentSocket } from "../human-goals/segmentSocket";
import { motionFailure } from "../motion/motionFailure";
import type { ISelfHold } from "./ISelfHold";
import type { ISupportInput } from "./ISupportInput";
import { supportSite } from "./supportSite";
import { supportSocket } from "./supportSocket";

/** Bind the declared touches of a body with itself to its measured surfaces. */
export function holdOneself(
  input: ISupportInput, contacts: readonly Base.ISelfSupportContact<string>[],
): IAutoMovieResult<ISelfHold[], IAutoMovieCompilerFinding, null> {
  const { rig, row: { performer, action, interval }, times, bones, end } = input;
  const holds: ISelfHold[] = [];
  for (const [i, { effector, on, start: opens, end: closes, role }] of contacts.entries()) {
    function fail(kind: string, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
      return motionFailure("motion.support", kind, i, "a timed touch of a measured place on the same body", reason,
        ["props", "selfContacts", i]);
    }
    const from: number | undefined = times.get(opens), to: number | undefined = times.get(closes);
    if (from === undefined || to === undefined || from < interval.start || from > to || to > end)
      return fail("timing", "The touch lies outside of the action.");
    const { side } = effector;
    const foot: boolean = effector.type === "foot";
    const tip = foot ? `${side}Foot` as const : `${side}Hand` as const;
    const wrist: boolean = "point" in effector && effector.point === "wrist";
    const site: string | undefined = wrist ? undefined : supportSite(effector as Base.ISupportEffector);
    const socket: IAutoMovieRigidTransform | undefined = wrist ? { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }
      : site === undefined ? undefined : supportSocket(rig, bones, tip, site);
    if (!socket) return fail("reference", "The touching part is not measured.");

    let touched: { bone: ISelfHold["on"]; frame: IAutoMovieRigidTransform } | undefined;
    let faces: ISelfHold["faces"] = "normal";
    if ("bone" in on && !("type" in on)) {
      if (!on.normal) faces = "none";
      touched = { bone: on.bone, frame: { position: on.point,
        rotation: on.normal ? Math3.rotationBetween({ x: 0, y: 1, z: 0 }, on.normal) : Q.identity() } };
    } else if ("type" in on && on.type === "site" && (on.entity ?? performer) === performer) touched = rig.sites.get(on.site);
    else if ("type" in on && on.type === "place" && on.name === "segmentSkin" && (on.entity ?? performer) === performer && !foot) {
      const skin: ReturnType<typeof segmentSocket> = segmentSocket(rig, on, action);
      if (!skin.success) return skin;
      touched = skin.value;
      faces = "place";
    } else return fail("service", "The touched place has no law on this body.");
    if (!touched || !bones[Index[touched.bone]]) return fail("reference", "The touched place is not measured.");
    if (wrist) faces = "none";
    holds.push({ limb: foot ? `${side}Leg` : `${side}Arm`, start: from, end: to, on: touched.bone, place: touched.frame, socket, faces,
      flat: faces === "place", contact: role === "pose" || wrist ? null : {
        performer, action, counterpart: performer, part: tip, start: from, end: to, kind: "bear",
        support: { kind: "person", subject: performer, type: "bone", bone: touched.bone } } });
  }
  return { success: true, value: holds };
}
