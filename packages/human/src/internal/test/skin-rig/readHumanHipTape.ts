import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { garmentWearerOwners } from "../../garment-wearer/garmentWearerOwners";

interface ISurface {
  readonly indices: ArrayLike<number>;
  readonly coordinates: ArrayLike<number>;
  readonly owners: readonly string[];
}

interface IHipTape {
  readonly girth: number;
  readonly hull: readonly IAutoMovieVector2[];
  readonly points: readonly IAutoMovieVector3[];
  readonly parts: readonly IHumanSkinContour[];
}

/**
 * Pull one level tape round the trunk and both thighs in millimetres.
 *
 * A thigh can project beyond a trunk that also surrounds its joint line.
 * Keep each contour once, including the actual right side. On the finished
 * skin the triangle owners distinguish a wrist crossing the same plane.
 * Separate sketches supply only trunk and thigh contours.
 */
export function readHumanHipTape(
  contours: readonly IHumanSkinContour[],
  center: IAutoMovieVector3,
  surface?: ISurface,
): IHipTape {
  const parts: readonly IHumanSkinContour[] = surface
    ? select(contours, surface)
    : contours;
  if (!parts.length) throw new Error(`No hip section at ${center.y} mm.`);
  const points: IAutoMovieVector3[] = parts.flatMap((part) => part.points);
  const tape: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(
    [{ points, chords: [], faces: [] }], center,
    { left: { x: 1, y: 0, z: 0 }, front: { x: 0, y: 0, z: 1 }, up: { x: 0, y: 1, z: 0 } },
  );
  return { girth: tape!.girth, hull: tape!.hull, points, parts };
}

/** Each chord of a selected contour crosses a triangle of the trunk or legs. */
function select(
  contours: readonly IHumanSkinContour[],
  { indices, owners, coordinates }: ISurface,
): IHumanSkinContour[] {
  const allowed: boolean[] = garmentWearerOwners(owners);
  return contours.filter(({ faces }) => faces.every((face) => {
    for (let i: number = 0; i < 3; ++i)
      if (!allowed[coordinates[3 * indices[3 * face + i]!]!]) return false;
    return true;
  }));
}
