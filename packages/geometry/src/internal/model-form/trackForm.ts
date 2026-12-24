import type { IAutoMovieModelShapeTrack } from "@automovie/interface";

import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import type { ISweepMeshCap } from "../mesh-sweep/ISweepMeshCap";
import type { ISweepMeshRing } from "../mesh-sweep/ISweepMeshRing";
import { emitSweepMesh } from "../mesh-sweep/emitSweepMesh";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import { spatialFrame } from "../spatial-path/spatialFrame";
import { spatialPathTable } from "../spatial-path/spatialPathTable";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { meshForm } from "./meshForm";
import { trackSegments } from "./trackSegments";

/** Equal arc runs in each authored span, retaining the exact span endpoints and bank. */
export function trackForm(
  { path, section, segments: stated }: IAutoMovieModelShapeTrack,
): IModelForm {
  const track = spatialPathTable(path);
  if (!track) throw new RangeError("Invalid spatial path or banking guide");
  const segments: number = stated ?? trackSegments(track, section);
  if (!(Number.isSafeInteger(segments) &&
    segments > 0))
    throw new RangeError("Invalid rail subdivisions");
  const width = section.length;
  const ends = path.closed ? 0 : 2;
  const walls = (path.points.length - ends / 2) * segments * width * 6;
  const failure = formCapacityFailure(
    walls + ends * width,
    walls + ends * 3 * (width - 2),
    { vertices: Math.floor(0xffffffff / 3), indices: 0xffffffff },
  );
  if (failure) throw new FormFailure("model.track", failure.errors);
  const region = triangulateRegion(section, [], "track");
  if (!region.success) throw new FormFailure("model.track", region.errors);
  const { triangles, ...plan } = region.value;
  const rings: ISweepMeshRing[] = [];
  let start = 0;
  append(start);
  for (const end of track.ends) {
    for (let i = 1; i <= segments; ++i)
      append(i === segments ? end : start + (end - start) * (i / segments));
    start = end;
  }
  const caps: ISweepMeshCap[] = path.closed
    ? []
    : [
        { ring: rings[0]!, outward: -1, triangles },
        { ring: rings.at(-1)!, outward: 1, triangles },
      ];
  const mesh = emitSweepMesh(rings, "flat", caps);
  return {
    ...meshForm({ type: "mesh", mesh }, false),
    track: { length: track.length, at: (distance) => spatialFrame(track, distance) },
  };

  function append(along: number): void {
    const frame = spatialFrame(track!, along);
    const locate = preparePoint(frame);
    rings.push({
      along,
      plan,
      winding: [1],
      frame: {
        origin: frame.position,
        x: rotateVector(frame.rotation, { x: 1, y: 0, z: 0 }),
        y: rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }),
        normal: rotateVector(frame.rotation, { x: 0, y: 0, z: 1 }),
      },
      points: plan.points.map(({ x, y }) => locate({ x, y, z: 0 })),
    });
  }
}
