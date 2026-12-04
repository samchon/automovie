import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameHeading } from "../reference-frames/humanFrameHeading";
import { prepareHumanColliderPlacementPlace } from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";
import type { IHumanCarriedCouplingFitRead } from "./placement/IHumanCarriedCouplingFitRead";

/*
 * A carried body's pelvis set back off the bearer's neck. A seat on the yoke
 * rests the borne seat socket, under the sitting bones, on the top of the back
 * behind the neck, and the pelvis reaches forward of that socket by about its
 * half depth, so on the yoke the front of the pelvis lay in the neck (87 mm for
 * the small woman on the average man's shoulders). The pelvis's colliders are
 * measured against the neck's once on the fitted key, and where they overlap
 * the whole borne body is set back toward the bearer's back across the floor by
 * the overlap over the distance's slope along that direction (read from one
 * more distance at the overlap's depth, since the two meet obliquely), so the
 * pelvis's front comes onto the neck's surface: the pelvis's half depth and the
 * neck's radius less the yoke's place behind the neck, read on the real shapes.
 * A body clear of the neck is left where the fit put it.
 * Parameter bearer: The bearer's body.
 * Parameter borne: The borne body.
 * Returns: The reader, at the fitted key, its placement and both bodies' key
 * bones, of the key, its placement set back when the pelvis meets the neck.
 */
export function prepareHumanCarriedNeckClear(
  bearer: IAutoMovieMotionHumanBody,
  borne: IAutoMovieMotionHumanBody,
): (read: IHumanCarriedCouplingFitRead) => IHumanCarriedCouplingFitRead {
  const pelvicSegments: IAutoMovieMotionHumanColliders.ISegment[] =
    borne.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        segment.bone === "hips",
    );
  const neckSegments: IAutoMovieMotionHumanColliders.ISegment[] =
    bearer.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        segment.bone === "neck",
    );
  // The distance of each pelvis shape to each neck shape, by the pelvis
  // segment, the neck segment, the pelvis shape and the neck shape, prepared
  // once: the shapes are the bodies' fixed colliders.
  const distances: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
  >[][][][] = pelvicSegments.map((a: IAutoMovieMotionHumanColliders.ISegment) =>
    neckSegments.map((b: IAutoMovieMotionHumanColliders.ISegment) =>
      a.shapes.map((s) =>
        b.shapes.map((t) =>
          AutoMovieEnginePhysics.preparePhysicalShapePairDistance(s, t),
        ),
      ),
    ),
  );
  const pelvicOf: ReturnType<
    typeof prepareHumanColliderPlacementPlace<number>
  > = prepareHumanColliderPlacementPlace(
    pelvicSegments,
    (segment: IAutoMovieMotionHumanColliders.ISegment): number =>
      pelvicSegments.indexOf(segment),
  );
  const neckOf: ReturnType<
    typeof prepareHumanColliderPlacementPlace<number>
  > = prepareHumanColliderPlacementPlace(
    neckSegments,
    (segment: IAutoMovieMotionHumanColliders.ISegment): number =>
      neckSegments.indexOf(segment),
  );
  return (read: IHumanCarriedCouplingFitRead): IHumanCarriedCouplingFitRead => {
    const pelvis: IAutoMovieResolvedBone | undefined =
    read.mine[AutoMovieEngineBoneIndex.hips];
    const neck: IAutoMovieResolvedBone | undefined =
    read.theirs[AutoMovieEngineBoneIndex.neck];
    const chest: IAutoMovieResolvedBone | undefined =
    read.theirs[AutoMovieEngineBoneIndex.chest];
    if (pelvis === undefined || neck === undefined || chest === undefined)
    return read;

  // The borne pelvis where the fit puts it, and the bearer's neck.
    const placed: IAutoMovieResolvedBones = read.mine.map(
    (
      resolved: IAutoMovieResolvedBone | undefined,
    ): IAutoMovieResolvedBone | undefined =>
      resolved && {
        ...resolved,
        worldPosition: read.fit.place(resolved.worldPosition),
        worldRotation: AutoMovieEngineQuaternion.multiply(
          read.fit.turn,
          resolved.worldRotation,
        ),
      },
  );
    const pelvic: ReturnType<typeof pelvicOf> = pelvicOf(placed);
    const neckShapes: ReturnType<typeof neckOf> = neckOf(read.theirs);
  // Each shape of the pelvis against each shape of the neck.
    const pairs: IPair[] = [];
    for (const m of pelvic)
    for (const y of neckShapes)
      for (const row of distances[m.prepared]![y.prepared]!)
        for (const distance of row)
          pairs.push({ pose: m.pose, other: y.pose, distance });
  // The least signed distance between the pelvis, moved by an offset, and
  // the neck.
    function least(offset: IAutoMovieVector3): number {
      let found: number = Infinity;
      for (const { pose, other, distance } of pairs)
      found = Math.min(
        found,
        distance(
          {
            ...pose,
            position: AutoMovieEngineVector3.add(pose.position, offset),
          },
          other,
        ),
      );
      return found;
    }
    const gap: number = least({ x: 0, y: 0, z: 0 });
    if (gap >= 0) return read;

  // Back across the floor, away from the way the bearer's chest faces. The
  // pelvis meets the neck obliquely (over its top), so the distance grows
  // with a backward shift at the slope of the contact normal on that
  // direction, not one for one: one more distance at the overlap's own
  // depth gives the slope, and the shift is the overlap over it.
    const yaw: number = (humanFrameHeading(chest.worldRotation) * Math.PI) / 180;
    const backward: IAutoMovieVector3 = {
      x: -Math.sin(yaw),
      y: 0,
      z: -Math.cos(yaw),
    };
    const probe: number = -gap;
    const slope: number =
    (least(AutoMovieEngineVector3.scale(backward, probe)) - gap) / probe;
    const back: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      backward,
      slope > 0 ? -gap / slope : probe,
    );
    const { place }: IHumanCarriedCouplingFitRead["fit"] = read.fit;
    return {
      ...read,
      fit: {
        ...read.fit,
        place: (point: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(place(point), back),
      },
    };
  };
}

/*
 * One shape of the pelvis against one of the neck: their poses and the
 * prepared distance between them.
 */
interface IPair {
  pose: IAutoMovieMotionHumanColliders.IPlaced["pose"];
  other: IAutoMovieMotionHumanColliders.IPlaced["pose"];
  distance: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
  >;
}
