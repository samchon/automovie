import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFrameBody,
  IAutoMovieRigSymmetryMap,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMirror } from "./IMirror";
import type { IMirroredBodyFrame } from "./IMirroredBodyFrame";
import type { IReading } from "./IReading";
import { mirrorVector } from "./mirrorVector";
import { restFrame } from "./restFrame";

/**
 * Mirror a frame of the body whose symmetry it is.
 *
 * With the frame `X` at rest in the root, its image `X'`, the map `M` and the signs `D` the
 * mirrored frame is `X'` times the inverse of `X'` times `M X D`. It is a proper frame also
 * for a mirror, because two reflections are a turn.
 */
export function mirrorBodyFrame(
  reading: IReading,
  mirror: IMirror,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  frame: IAutoMovieFrameBody,
): IMirroredBodyFrame {
  const { layout: { rig, names, links, places }, images, declared: { map }, body } = mirror;
  const { at, ...plain } = frame;
  const found = frame.frame === undefined
    ? { kind: "link" as const, index: places.indexOf(0) }
    : names.frames.get(frame.frame);
  // An unknown name is reported where the image is resolved, and matter has no rest frame.
  if (found === undefined || found.kind === "loose")
    return { image: frame, by: AutoMovieGeometryRigReadingOperations.IDENTITY };
  const link: boolean = found.kind === "link";
  const number: number = link
    ? images.links[places[found.index]!]!
    : images.sites[found.index]!;
  const own: IAutoMovieRigidTransform | null = placeAtRest(
    link ? places[found.index]! : -1,
    link ? -1 : found.index,
  );
  const other: IAutoMovieRigidTransform | null = placeAtRest(
    link ? number : -1,
    link ? -1 : number,
  );
  const image: IAutoMovieFrameBody = frame.frame === undefined
    ? plain
    : { ...plain, frame: link ? links[number]!.id : rig.sites![number]!.id };
  if (own === null || other === null) return { image, by: AutoMovieGeometryRigReadingOperations.IDENTITY };
  const column = (axis: IAutoMovieVector3): IAutoMovieVector3 => mapDirection(
    map,
    AutoMovieGeometryQuaternion.rotateVector(own.rotation, mirrorVector(mirror, axis, false)),
  );
  const by: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(other)({
    position: mapPlace(map, own.position),
    rotation: AutoMovieGeometryMath.quaternionFromBasis(
      column({ x: 1, y: 0, z: 0 }),
      column({ x: 0, y: 1, z: 0 }),
      column({ x: 0, y: 0, z: 1 }),
    ),
  });
  if (at === undefined) return { image, by };
  const place: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    by.rotation,
    mirrorVector(mirror, { x: at.along, y: 0, z: at.across ?? 0 }, false),
  );
  if (Math.abs(place.y) > AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE * AutoMovieGeometryVector3.length(place))
    AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
      kind: "unsupported", segments: [...segments, "at"], expected: "A site whose image has the mirrored normal",
      reason: `The surface of "${image.frame}" is no image of that of "${frame.frame}".`, fix: "State the place for each side.",
    });
  // A share counts along one axis of its site, so each axis has to go to one axis of the image.
  if (at.unit === "share" && [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }].some((axis) => {
    const { x, z } = AutoMovieGeometryQuaternion.rotateVector(by.rotation, mirrorVector(mirror, axis, false));
    return Math.max(Math.abs(x), Math.abs(z)) < 1 - AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE;
  }))
    AutoMovieGeometryRigReadingOperations.addFinding(reading.report, {
      kind: "unsupported", segments: [...segments, "at"], expected: "A site whose axes go to axes of its image",
      reason: `The shares of "${frame.frame}" count along axes that no axis of "${image.frame}" mirrors.`, fix: "State the place for each side.",
    });
  return { by, image: { ...image, at: { along: place.x, across: place.z, ...(at.unit !== undefined && { unit: at.unit }) } } };

  function placeAtRest(
    ofLink: number,
    ofSite: number,
  ): IAutoMovieRigidTransform | null {
    if (ofSite < 0) return restFrame(reading, body, ofLink);
    const { on } = rig.sites![ofSite]!;
    return on.type === "loose"
      ? null
      : AutoMovieGeometryRigidTransform.prepareCompose(restFrame(reading, body, places[names.frames.get(on.id)!.index]!))(
          on.frame,
        );
  }
}

/** The image of a direction in the root. */
function mapDirection(
  map: IAutoMovieRigSymmetryMap,
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  return map.type === "turn"
    ? AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.prepareAxisAngle(map.axis)(map.angle), direction)
    : AutoMovieGeometryVector3.addScaled(direction, map.normal, -2 * AutoMovieGeometryVector3.dot(direction, map.normal));
}

/** The image of a place in the root. */
function mapPlace(
  map: IAutoMovieRigSymmetryMap,
  place: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.add(map.point, mapDirection(map, AutoMovieGeometryVector3.subtract(place, map.point)));
}
