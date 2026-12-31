import type {
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinKeys,
} from "@automovie/geometry";

/** How many numbers place one link in the frames of a posed rig. */
const FRAME: number = 7;

/**
 * Whether two poses of a drawn rig are shown to give a skin one surface, bit for bit.
 *
 * Equal bits in the declared inputs give the same surface, however the rest of the rig stands.
 * For fitted layers these inputs include the hung cloth, its riders, the wearer and obstacles.
 * Only a prepared solver can reuse an identical pose without a list of inputs.
 */
export function sharesSurface(
  { prepared, depends }: Pick<AutoMovieGeometrySkinKeys.ISkin, "prepared" | "depends">,
  from: Posed,
  to: Posed,
): boolean {
  if (depends === undefined) return prepared !== undefined && from === to;
  if (from === to) return true;
  for (const coordinate of depends.coordinates)
    if (!Object.is(from.values[coordinate], to.values[coordinate])) return false;
  for (const link of depends.links)
    for (let at: number = FRAME * link; at < FRAME * (link + 1); ++at)
      if (!Object.is(from.frames[at], to.frames[at])) return false;
  return true;
}

type Posed = AutoMovieGeometryRigPoseOperations.IPosedRig;
