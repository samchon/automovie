import {
  AutoMovieGeometryMath as GeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieFrameBody,
  IAutoMovieRigSymmetryMap,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY } from "./IDENTITY";
import type { IMirror } from "./IMirror";
import type { IMirroredBodyFrame } from "./IMirroredBodyFrame";
import type { IReading } from "./IReading";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";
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
  segments: ReadingPath,
  frame: IAutoMovieFrameBody,
): IMirroredBodyFrame {
  const { layout: { rig, names, links, places }, images, declared: { map }, body } = mirror;
  const { at, ...plain } = frame;
  const found = frame.frame === undefined
    ? { kind: "link" as const, index: places.indexOf(0) }
    : names.frames.get(frame.frame);
  // An unknown name is reported where the image is resolved, and matter has no rest frame.
  if (found === undefined || found.kind === "loose")
    return { image: frame, by: IDENTITY };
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
  if (own === null || other === null) return { image, by: IDENTITY };
  const column = (axis: IAutoMovieVector3): IAutoMovieVector3 => mapDirection(
    map,
    Q.rotateVector(own.rotation, mirrorVector(mirror, axis, false)),
  );
  const by: IAutoMovieRigidTransform = Rigid.prepareRelative(other)({
    position: mapPlace(map, own.position),
    rotation: GeometryMath.quaternionFromBasis(
      column({ x: 1, y: 0, z: 0 }),
      column({ x: 0, y: 1, z: 0 }),
      column({ x: 0, y: 0, z: 1 }),
    ),
  });
  if (at === undefined) return { image, by };
  const place: IAutoMovieVector3 = Q.rotateVector(
    by.rotation,
    mirrorVector(mirror, { x: at.along, y: 0, z: at.across ?? 0 }, false),
  );
  if (Math.abs(place.y) > UNIT_TOLERANCE * V.length(place))
    addFinding(reading.report, {
      kind: "unsupported", segments: [...segments, "at"], expected: "A site whose image has the mirrored normal",
      reason: `The surface of "${image.frame}" is no image of that of "${frame.frame}".`, fix: "State the place for each side.",
    });
  return { by, image: { ...image, at: { along: place.x, across: place.z } } };

  function placeAtRest(
    ofLink: number,
    ofSite: number,
  ): IAutoMovieRigidTransform | null {
    if (ofSite < 0) return restFrame(reading, body, ofLink);
    const { on } = rig.sites![ofSite]!;
    return on.type === "loose"
      ? null
      : Rigid.prepareCompose(restFrame(reading, body, places[names.frames.get(on.id)!.index]!))(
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
    ? Q.rotateVector(Q.prepareAxisAngle(map.axis)(map.angle), direction)
    : V.addScaled(direction, map.normal, -2 * V.dot(direction, map.normal));
}

/** The image of a place in the root. */
function mapPlace(
  map: IAutoMovieRigSymmetryMap,
  place: IAutoMovieVector3,
): IAutoMovieVector3 {
  return V.add(map.point, mapDirection(map, V.subtract(place, map.point)));
}
