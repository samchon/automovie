import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieModelRig,
  IAutoMovieResolvedRig,
  IAutoMovieRigEnd,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";

import type { IMadeRig } from "./IMadeRig";
import type { IOpenRig } from "./IOpenRig";
import type { IRigFinding } from "./IRigFinding";
import { admitMade } from "./admitMade";
import { rigFinding } from "./rigFinding";

/**
 * Give each end that states none its place at rest: where its site lies in the frame of
 * its first link while every joint has its rest value.
 *
 * With rest values of 0 that is the product of the frames of the joints. Any other rest
 * needs one sweep of the rig without those ends.
 */
export function placeEnds(rig: IOpenRig): IAutoMovieStagingResult<IMadeRig> {
  if (rig.ends.every((end) => end.rest !== undefined))
    return { success: true, value: { ...rig, ends: rig.ends.map((end) => ({ ...end, rest: end.rest! })) } };
  const frames: IAutoMovieStagingResult<ReadonlyMap<string, IAutoMovieRigidTransform>> = restFrames(rig);
  if (!frames.success) return frames;
  const errors: IRigFinding[] = [];
  const ends: readonly IAutoMovieRigEnd[] = rig.ends.flatMap((end, index: number): readonly IAutoMovieRigEnd[] => {
    if (end.rest !== undefined) return [{ ...end, rest: end.rest }];
    const from: IAutoMovieRigidTransform | undefined = frames.value.get(end.from);
    const on = rig.sites?.find((site) => site.id === end.site)?.on;
    const link: IAutoMovieRigidTransform | undefined = on?.type === "link" ? frames.value.get(on.id) : undefined;
    if (from !== undefined && on?.type === "link" && link !== undefined)
      return [{
        ...end,
        rest: AutoMovieGeometryRigidTransform.prepareRelative(from)(
          AutoMovieGeometryRigidTransform.prepareCompose(link)(on.frame),
        ),
      }];
    errors.push(lost(end, index, from !== undefined, on?.type));
    return [];
  });
  return errors.length > 0
    ? { success: false, value: null, errors }
    : { success: true, value: { ...rig, ends } };
}

function lost(end: IAutoMovieModelRig.IEnd, index: number, begins: boolean, on: "link" | "loose" | undefined): IRigFinding {
  if (begins && on === "loose")
    return rigFinding({
      kind: "missing",
      segments: ["entity", "rig", "ends", index, "rest"],
      value: end.id,
      expected: "The place of the site at rest",
      reason: `The site "${end.site}" rides matter that moves by itself, so no joint gives its place.`,
      fix: "State rest.",
    });
  return rigFinding({
    kind: "reference",
    segments: ["entity", "rig", "ends", index, begins ? "site" : "from"],
    value: begins ? end.site : end.from,
    expected: begins ? "A site of the rig" : "A link of the rig",
    reason: `The end "${end.id}" names no such part.`,
    fix: "Name a joint, the root or a site of the model.",
  });
}

/** Frames of all links in the root while every joint has its rest value. */
function restFrames(rig: IOpenRig): IAutoMovieStagingResult<ReadonlyMap<string, IAutoMovieRigidTransform>> {
  const joints: readonly IAutoMovieRigJoint[] = rig.joints ?? [];
  const still: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.identity(),
  };
  if (joints.every((joint) => freedomsOf(joint).every((freedom) => freedom.rest === 0))) {
    const frames: Map<string, IAutoMovieRigidTransform> = new Map([[rig.links[0]!.id, still]]);
    for (const joint of joints)
      frames.set(joint.child, AutoMovieGeometryRigidTransform.prepareCompose(frames.get(joint.parent)!)(joint.frame));
    return { success: true, value: frames };
  }
  const admitted: IAutoMovieStagingResult<IAutoMovieResolvedRig> = admitMade({
    ...rig,
    ends: rig.ends.flatMap((end) => end.rest === undefined ? [] : [{ ...end, rest: end.rest }]),
    carriers: [],
    symmetries: [],
    habits: [],
    relations: [],
  });
  if (!admitted.success) return admitted;
  const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = AutoMovieKinematicsTreeSweep.sweep({
    rig: admitted.value,
    pose: {
      body: 0,
      root: still,
      values: Float64Array.from(admitted.value.coordinates.map((coordinate) => coordinate.rest)),
      velocity: null,
      rates: null,
    },
    want: {},
  });
  if (!swept.success) return swept;
  const { frames } = swept.value;
  return {
    success: true,
    value: new Map(admitted.value.links.map((link, index: number): [string, IAutoMovieRigidTransform] => {
      const at = (offset: number): number => frames[index * 7 + offset]!;
      return [link.id, {
        position: { x: at(0), y: at(1), z: at(2) },
        rotation: { x: at(3), y: at(4), z: at(5), w: at(6) },
      }];
    })),
  };
}

function freedomsOf({ motion }: IAutoMovieRigJoint): readonly IAutoMovieRigFreedom[] {
  return motion.type === "ball" ? [motion.x, motion.y, motion.twist] : motion.axes;
}
