import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { placeLevel } from "../human-gait/placeLevel";
import { soleHeading } from "../human-gait/soleHeading";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IBearing } from "./IBearing";
import type { IPostureKey } from "./IPostureKey";
import type { IStanceScript } from "./IStanceScript";
import type { ISupportInput } from "./ISupportInput";

/** The joints that carry a trunk upright over straight legs. */
const UPRIGHT: readonly AutoMovieHumanoidBone[] = ["spine", "chest", "leftUpperLeg", "leftLowerLeg", "leftFoot",
  "rightUpperLeg", "rightLowerLeg", "rightFoot"];

/**
 * Read a rise from a seat, or a shift along it, as the script of a stance.
 *
 * The seat bears until it lets go. A rise ends in a level standing posture, and a
 * shift bears again beside the first place. Both feet stay where they are.
 */
export function scriptSeatShift(
  input: ISupportInput, part: Extract<IHumanAction.Part, { type: "standUp" | "scoot" }>, driven: ReadonlySet<AutoMovieHumanLimb>,
): IAutoMovieResult<IStanceScript, IAutoMovieCompilerFinding, null> {
  const { rig, root, bones, entry, times, end, row: { action, entryBase, interval: { start } } } = input;
  function fail(kind: string, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    return motionFailure("motion.seat", kind, action, "a body seated with both feet planted", reason, ["props"]);
  }
  function entered(name: Reader.IContact["part"]): Reader.IContact | undefined {
    return entry.find((contact: Reader.IContact): boolean => contact.part === name);
  }
  const seat: Reader.IContact | undefined = entered("seat");
  const left: Reader.IContact | undefined = entered("leftFoot"), right: Reader.IContact | undefined = entered("rightFoot");
  if (entryBase !== "seated" || !seat || !left || !right) return fail("base", "The seat or a foot does not bear on entry.");
  if (part.type === "standUp" && (part.props.push === "armrests" || (part.props.to ?? "front") !== "front"))
    return fail("service", "An armrest push or a turn needs stations of its own.");
  const leaves: number | undefined = times.get(part.props.times.seatOff);
  const arrives: number | undefined = times.get(part.type === "standUp" ? part.props.times.standing : part.props.times.seatContact);
  if (leaves === undefined || arrives === undefined || leaves < start || leaves >= arrives || arrives > end)
    return fail("timing", "The seat is left before the body arrives.");

  function stay(contact: Reader.IContact, site: string, from: number, to: number): IBearing {
    return { site, part: contact.part, start: from, end: to, inherited: { ...contact, action, start: from, end: to },
      ...(contact.part !== "seat" && { limb: contact.part === "leftFoot" ? "leftLeg" : "rightLeg" }) };
  }
  const bearings: IBearing[] = [stay(seat, "seat", start, leaves), stay(left, "soleLeft", start, end), stay(right, "soleRight", start, end)];
  const keys: IPostureKey[] = [];
  if (part.type === "standUp") {
    // The attitude that stands level is what undoes the entered tilt, about its own axes.
    const { pitch, roll } = levelTurn(root);
    const joints: IPostureKey["joints"] = {};
    for (const bone of UPRIGHT) if (rig.parents.has(bone)) joints[bone] = [0, 0, 0];
    keys.push({ second: arrives, stop: true, yaw: 0, pitch, roll, joints });
  } else {
    const socket: IAutoMovieRigidTransform | undefined = rigSite(rig, bones, "seat");
    if (!socket) return fail("reference", "The seat of the body is not measured.");
    const { by, side } = part.props;
    const shift: IAutoMovieVector3 = placeLevel({ x: 0, y: 0, z: 0 }, soleHeading(root), { x: side === "left" ? by : -by, y: 0, z: 0 }).position;
    const place: IAutoMovieVector3 = V.add(Rigid.preparePoint(root)(socket.position), shift);
    const support: Reader.IContact["support"] = seat.support.kind === "ground" && seat.support.frame
      ? { ...seat.support, frame: { ...seat.support.frame, position: V.add(seat.support.frame.position, shift) } } : seat.support;
    bearings.push({ site: "seat", part: "seat", start: arrives, end, support, headed: true,
      frame: placeLevel(place, soleHeading(root), { x: 0, y: 0, z: 0 }) });
  }
  return { success: true, value: { keys, driven, minimumJerk: true, windows: { flights: [],
    bearings: bearings.sort((a: IBearing, b: IBearing): number => a.start - b.start),
    boundaries: [...new Set([start, leaves, ...(part.type === "scoot" ? [arrives] : []), end])] } } };
}

/** The pitch and roll in a root's own frame after which it stands level. */
function levelTurn({ rotation }: IAutoMovieRigidTransform): { pitch: number; roll: number } {
  // Rx(pitch) Rz(roll) takes the root's +Y to the vertical as the root sees it.
  const up: IAutoMovieVector3 = Q.rotateVector(Q.inverse(rotation), { x: 0, y: 1, z: 0 });
  return { roll: -Math.asin(Math.max(-1, Math.min(1, up.x))) / Q.DEG2RAD, pitch: Math.atan2(up.z, up.y) / Q.DEG2RAD };
}
