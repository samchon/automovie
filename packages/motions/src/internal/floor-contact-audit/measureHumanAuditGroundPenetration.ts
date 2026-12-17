import { AutoMovieCoreBoneIndex, AutoMovieCorePhysics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import type { HumanAuditFloor } from "./HumanAuditFloor";
import { LEGS } from "./LEGS";
import { measureHumanAuditFloorPenetration } from "./measureHumanAuditFloorPenetration";
import { prepareHumanAuditFloors } from "./prepareHumanAuditFloors";
import { prepareHumanAuditFootFloor } from "./prepareHumanAuditFootFloor";
import { readHumanAuditContactWindows } from "./readHumanAuditContactWindows";

/** Read each leg against the floor under its own foot. */
export function measureHumanAuditGroundPenetration(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  rate: number = 24,
): IAutoMovieMotionHumanAuditMeasure {
  let worst: IAutoMovieMotionHumanAuditMeasure = {
    value: 0,
    time: 0,
    where: "none",
  };
  const windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[] =
    readHumanAuditContactWindows(motion, subject);
  const under: (t: number) => HumanAuditFloor | null =
    prepareHumanAuditFloors(motion, subject, windows);
  // A leg is read against the floor under its own foot, the rest of the
  // body against the floor under the person: a person on two treads has
  // one leg over each.
  const underLeft: (
    t: number,
    floor: HumanAuditFloor | null,
  ) => HumanAuditFloor | null =
    prepareHumanAuditFootFloor(motion, "left", windows);
  const underRight: (
    t: number,
    floor: HumanAuditFloor | null,
  ) => HumanAuditFloor | null =
    prepareHumanAuditFootFloor(motion, "right", windows);
  // Each segment's shapes' bounds, prepared once with the segment.
  const place: ReturnType<
    typeof prepareHumanColliderPlacementPlace<
      ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeBoundsLowest>[]
    >
  > = prepareHumanColliderPlacementPlace(
    body.colliders.segments,
    (
      segment: IAutoMovieMotionHumanColliders.ISegment,
    ): ReturnType<
      typeof AutoMovieCorePhysics.preparePhysicalShapeBoundsLowest
    >[] =>
      segment.shapes.map(
        (
          shape: IAutoMoviePhysicalShape,
        ): ReturnType<
          typeof AutoMovieCorePhysics.preparePhysicalShapeBoundsLowest
        > => AutoMovieCorePhysics.preparePhysicalShapeBoundsLowest(shape),
      ),
  );
  const bonesAt: (t: number) => IAutoMovieResolvedBones =
    motion.bones(subject);
  for (const t of readHumanAuditSampleTimes(0, motion.end, rate)) {
    const floor: HumanAuditFloor | null = under(t);
    if (floor === null) continue;
    const left: HumanAuditFloor | null = underLeft(t, floor);
    const right: HumanAuditFloor | null = underRight(t, floor);
    for (const { bone, pose, shapes, prepared } of place(bonesAt(t)))
      for (let s: number = 0; s < shapes.length; ++s) {
        const leg: AutoMovieHumanSide | undefined =
          LEGS[AutoMovieCoreBoneIndex[bone]];
        const level: HumanAuditFloor | null =
          leg === undefined ? floor : leg === "left" ? left : right;
        if (level === null) continue;
        const depth: number = measureHumanAuditFloorPenetration(
          level,
          pose,
          prepared[s]!,
        );
        if (depth > worst.value) worst = { value: depth, time: t, where: bone };
      }
  }
  return worst;
}
