import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { ISupportInput } from "../human-support/ISupportInput";
import { prepareRimPlane } from "./prepareRimPlane";

// Sweep a candidate once. A descent step keeps a fixed vector of residuals
// and differentiates only the overlapping pairs. Test the resulting pose
// against the full set before admitting it, including newly active pairs.
export function prepareCrossingClearance(input: ISupportInput) {
  const body = input.rig.geometry ?? input.rig.segments ?? input.rig.profile;
  const prop = input.crossing;
  if (!body || !prop?.shapes?.length) return;
  const self = preparePairs(body, null);
  const obstacle = preparePairs(body, {
    segments: [{ bone: prop.subject, shapes: prop.shapes }],
    joints: [],
  });
  const fixed = new Map([[prop.subject, prop.frame]]);
  const placement = prop.frame;
  const top = Math.max(
    ...prop.shapes.map((shape) => Geometry.preparePhysicalShapeBounds(shape)(placement).max.y),
  );
  const low = new Map(body.segments.filter(({ bone }) => bone.endsWith("Foot") || bone.endsWith("Toes"))
    .map(({ bone, shapes }) => [bone, shapes.map((shape) => Geometry.preparePhysicalShapeBoundsLowest(shape))]));
  const carriers = body.segments.filter((s) => s.shapes.length).map((
    { bone },
  ) =>
    ({ bone, index: Index[bone as Bone] }));
  const frames = new Map<string, Frame>();
  return function constraints() {
    const active = new Map<number | string, (
      frame: Frame,
      bones: Bones,
    ) => number>();
    function inspect(root: Frame, bones: Bones): boolean | undefined {
      const place = Rigid.prepareCompose(root);
      for (const { bone, index } of carriers)
        frames.set(bone, place(Rigid.bone(bones[index]!)));
      const size = active.size;
      const human = self(frames, frames, (key, a, b, depth, distance) => {
        if (depth <= Film.FILM_SELF - Film.FILM_REFINEMENT || active.has(key))
          return;
        const i = Index[a as Bone], j = Index[b as Bone];
        // Match the activation margin (FILM_SELF - FILM_REFINEMENT) so newly
        // activated pairs are C^0 continuous across the span boundary while
        // retaining a full 1 mm safety margin inside FILM_SELF.
        active.set(key, (_, pose) => Math.max(0, -distance(Rigid.bone(pose[i]!), Rigid.bone(pose[j]!)) -
          (Film.FILM_SELF - Film.FILM_REFINEMENT)));
      });
      const rigid = obstacle(frames, fixed, (
        key,
        a,
        _b,
        depth,
        distance,
        limb,
        solid,
      ) => {
        const i = Index[a as Bone];
        const feet = low.get(a);
        const rigidKey = feet ? a : -key - 1;
        if (
          depth <= Film.FILM_RIGID - Film.FILM_REFINEMENT || active.has(rigidKey)
        )
          return;
        // A foot inside a thin slab can have constant signed wire depth.
        // A step crosses over the top. Use its supporting plane to direct
        // the correction, including every solid carried by this foot.
        if (feet) {
          active.set(rigidKey, (frame, pose) => {
            const world = Rigid.prepareCompose(frame)(Rigid.bone(pose[i]!));
            let gap = 0;
            for (const read of feet) gap = Math.max(gap, top - read(world));
            return gap;
          });
          return;
        }
        if (solid.kind === "box" && (a.endsWith("Leg") || a.includes("Thumb"))) {
          const plane = prepareRimPlane(limb, solid, placement);
          active.set(rigidKey, (frame, pose) => plane(Rigid.prepareCompose(frame)(Rigid.bone(pose[i]!))));
          return;
        }
        active.set(rigidKey, (frame, pose) => Math.max(0, -distance(
          Rigid.prepareCompose(frame)(Rigid.bone(pose[i]!)), placement)));
      });
      if (!human || !rigid) return undefined;
      return active.size > size;
    }
    return { inspect, active };
  };
}
