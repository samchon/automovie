import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigSymmetryMap,
  IAutoMovieStagingCycle,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMirror } from "./IMirror";
import type { IReading } from "./IReading";
import { bodyLayout } from "./bodyLayout";
import { findBody } from "./findBody";

/** Find a symmetry of a body. `null` with the fault in the report, or for a refused rig. */
export function findMirror(
  reading: IReading,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  { body: id, symmetry }: IAutoMovieStagingCycle.ISymmetry,
): IMirror | null {
  const body: number = findBody(
    reading.report,
    reading.bodies,
    [...segments, "body"],
    id,
  );
  const layout: AutoMovieGeometryRigReadingOperations.IRigLayout | null = body < 0
    ? null
    : bodyLayout(reading, body);
  if (layout === null) return null;
  const { symmetries = [] } = layout.rig;
  const index: number = symmetries.findIndex(
    (one): boolean => one.id === symmetry,
  );
  if (index < 0) {
    AutoMovieGeometryRigReadingOperations.refuseName(
      reading.report,
      [...segments, "symmetry"],
      symmetry,
      `a symmetry of "${id}"`,
      symmetries.map((one): string => one.id),
    );
    return null;
  }
  const declared = symmetries[index]!;
  return {
    id,
    body,
    layout,
    declared,
    images: reading.rigs[body]!.symmetries[index]!,
    signs: signsOf(declared.map),
    hand: declared.map.type === "mirror" ? -1 : 1,
  };
}

/** The sign that belongs to each axis: the axis nearest to the normal of a mirror is turned over. */
function signsOf(map: IAutoMovieRigSymmetryMap): IAutoMovieVector3 {
  if (map.type === "turn") return { x: 1, y: 1, z: 1 };
  const [x, y, z] = [
    Math.abs(map.normal.x),
    Math.abs(map.normal.y),
    Math.abs(map.normal.z),
  ];
  if (x >= y && x >= z) return { x: -1, y: 1, z: 1 };
  return y >= z ? { x: 1, y: -1, z: 1 } : { x: 1, y: 1, z: -1 };
}
