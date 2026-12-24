import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IAerialInput } from "../human-aerial/IAerialInput";
import { prepareAerialTrack } from "../human-aerial/prepareAerialTrack";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { sameAttitude } from "../human-support/sameAttitude";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { enteredGrips } from "./enteredGrips";

export function prepareHangingRelease(
  action: IHumanAction,
  rig: IRig,
  root: Frame,
  joints: readonly IAutoMovieJointPose[],
  contacts: readonly Reader.IContact[],
  station?: IAerialInput["station"],
): Result<ISupportTrack, Finding, null> {
  const { row, parts, aerial } = action;
  const { start, end } = row.interval;
  const fall = parts.find((p) => p.type === "flightFall");
  const release = fall &&
    row.instants.find((i) => i.name === fall.props.start)?.filmSecond;
  if (!aerial || release === undefined || !(start <= release))
    return motionFailure("motion.hanging", "timing", row.action, "a placed release at or after entry",
      "The suspended interval has no release on the flight clock.");
  if (
    V.distance(aerial.origin, root.position) !== 0 ||
    !sameAttitude(aerial.entry.rotation, root.rotation)
  )
    return motionFailure("motion.hanging", "support", row.action, "the fitted hanging root at release",
      "The flight would jump from the entered posture to a different origin.");
  const held = enteredGrips(
    row,
    rig,
    root,
    joints,
    contacts,
    Math.min(end, release),
    station,
  );
  if (!held.success) return held;
  const { bones } = held.value;
  // The aerial clock measures descent from the root to the landing plane.
  // That is the fall of both feet only when both posed soles share its datum.
  const descent: number = aerial.origin.y - aerial.exit.position.y;
  for (const name of ["soleLeft", "soleRight"]) {
    const sole: Frame | undefined = rigSite(rig, bones, name);
    if (!sole) return motionFailure("motion.hanging", "reference", name, "a posed sole",
      "The release height needs both measured soles.");
    const offset: number = Q.rotateVector(root.rotation, sole.position).y;
    if (!(descent + offset > 0 && Math.abs(offset) <= Tolerance.FILM_SITE))
      return motionFailure("motion.hanging", "support", name, "both soles clear at the scheduled release height",
        "The posed sole cannot land at the planned touchdown.");
  }
  const flight = prepareAerialTrack(
    aerial,
    rig,
    action,
    joints,
    station,
    bones,
  );
  if (!flight.success) return flight;
  const pose: ITravelPose = {
    root,
    joints,
    limbs: {},
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
  };
  const track: ISupportTrack = flight.value;
  return {
    success: true,
    value: {
      ...track,
      contacts: [...held.value.contacts, ...track.contacts],
      at(second, left) {
        const time: number = Math.min(second, end);
        return time < release || (time === release && left)
          ? pose
          : track.at(time, left);
      },
    },
  };
}
