import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";

/** Solve the least shoulder opening that clears the entered trunk at the carrying flexion. */
export function prepareCarrySocket(
  rig: IRig, actor: Reader.ISubject, side: AutoMovieHumanSide, grip: Frame, flexion: number,
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  const upper = `${side}UpperArm` as const;
  const lower = `${side}LowerArm` as const;
  const hand = `${side}Hand` as const;
  const { resolve, skeleton } = rig;
  const shoulder = skeleton?.bones.find(({ bone }) => bone === upper);
  const elbow = skeleton?.bones.find(({ bone }) => bone === lower);
  const range = shoulder &&
    Rom.readJointRomConstraint(upper, shoulder.constraint)?.abduction;
  const bend = elbow &&
    Rom.readJointRomConstraint(lower, elbow.constraint)?.flexion;
  const body = rig.geometry ?? rig.segments ?? rig.profile;
  if (!resolve || !skeleton || !body || !range || !bend || !actor.bones)
    return motionFailure("motion.custody", "reference", side, "an articulated arm and trunk geometry",
      "The carrying posture cannot be measured.");
  if (bend.min <= flexion && flexion <= bend.max) {
    // Admitted elbow flexion.
  } else return motionFailure("motion.custody", "range", flexion, "an admitted elbow angle",
    "The carrying flexion exceeds the elbow range.");
  const trunk = ["hips", "spine", "chest", "upperChest", "neck"] as const;
  const surfaces = trunk.flatMap((bone) => {
    const joint = actor.bones![Index[bone]];
    if (!joint) return [];
    const frame = Rigid.bone(joint);
    return body.segments.filter((s) => s.bone === bone).flatMap((s) =>
      s.shapes.map((shape) => ({ shape, frame })),
    );
  });
  const pairs = body.segments.filter((s) => s.bone === lower).flatMap((s) =>
    s.shapes.flatMap((arm) =>
      surfaces.map(({ shape, frame }) => ({
        frame,
        gap: Physics.preparePhysicalShapePairDistance(arm, shape),
      })),
    ),
  );
  if (!pairs.length)
    return motionFailure("motion.custody", "reference", side, "forearm and trunk colliders",
      "No material pair establishes carrying clearance.");
  const pose = actor.motion?.pose ??
    { skeleton: skeleton.id, root: null, joints: [] };
  const retained = pose.joints.filter(
    ({ bone }) => bone !== upper && bone !== lower && bone !== hand,
  );
  const place = (abduction: number) => resolve({
    ...pose,
    joints: [
      ...retained,
      { bone: upper, flexion: 0, abduction, twist: 0 },
      { bone: lower, flexion, abduction: 0, twist: 0 },
      { bone: hand, flexion: 0, abduction: 0, twist: 0 },
    ],
  });
  const clearance = (abduction: number): number | undefined => {
    const arm = place(abduction)[Index[lower]];
    if (!arm) return undefined;
    const frame = Rigid.bone(arm);
    let distance = Infinity;
    for (const pair of pairs) distance = pair.gap(frame, pair.frame, distance);
    return distance - Film.FILM_SELF;
  };
  // automovie aae68a6b2c solveHumanCarryAbduction. Retain the clear end of
  // the signed-distance bracket at the rig's angular resolution.
  let angle = Math.max(0, range.min);
  const low = clearance(angle);
  if (low === undefined)
    return motionFailure("motion.custody", "reference", lower, "a resolved forearm at minimum abduction",
      "The carrying arm failed to resolve.", [],
      { termination: "missingEvidence", witness: { task: `carrySocket:${side}` } });
  if (low < 0) {
    const high = clearance(range.max);
    if (high === undefined || high < 0 || range.max <= angle)
      return motionFailure("motion.custody", "reach", side, "a carrying arm clear of the trunk",
        "The shoulder range does not admit a clear forearm.", [],
        {
          termination: "infeasible",
          witness: {
            task: `carrySocket:${side}`,
            ...(high !== undefined ? { measured: high, bound: 0, unit: "m", signedSlack: high } : {}),
          },
        });
    angle = Math3.bracketedCrossing({ f: (a) => clearance(a) ?? -Infinity, past: (
      gap,
    ) => gap >= 0,
      low: angle, high: range.max, known: { low, high }, tolerance: Rom.ROM_TOLERANCE }).high;
  }
  const wrist = place(angle)[Index[hand]];
  if (!wrist) return motionFailure("motion.custody", "reference", hand, "a resolved wrist",
    "The carrying grip has no carrier.");
  return {
    success: true,
    value: Rigid.prepareCompose(actor.root)(
      Rigid.prepareCompose(Rigid.bone(wrist))(grip),
    ),
  };
}
