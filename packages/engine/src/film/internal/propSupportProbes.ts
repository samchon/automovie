import {
  IAutoMoviePropBox,
  type IAutoMoviePropSupportFace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineSpace } from "../../space/index";

/*
 * The ground-plan points where a staged prop's footprint and a face are probed
 * for contact, from both sides.
 *
 * They are the footprint's four corners and its centre where those land on the
 * face, and the face's own ring corners, holes included, where those land under
 * the footprint. One side alone would be wrong in one direction each: a prop
 * standing on a patch smaller than itself covers none of its own probes with
 * the patch, and a patch wider than the prop is never reached at its corners.
 * propSupportGap reads them against a face under a prop, and
 * environmentSupportReport against an underside over one. Empty when the
 * footprint does not stand over the face at all.
 */
export function propSupportProbes(
  face: IAutoMoviePropSupportFace,
  bounds: IAutoMoviePropBox,
): IAutoMovieVector3[] {
  const contains: (x: number, z: number) => boolean =
    AutoMovieEngineSpace.prepareFootprintContains(face.polygon);
  return [
    ...footprintProbes(bounds).filter((probe: IAutoMovieVector3): boolean =>
      contains(probe.x, probe.z),
    ),
    ...[
      ...face.polygon.outer.points,
      ...face.polygon.holes.flatMap(
        (
          hole: IAutoMoviePropSupportFace["polygon"]["holes"][number],
        ): readonly IAutoMovieVector3[] => hole.points,
      ),
    ].filter((corner: IAutoMovieVector3): boolean =>
      underFootprint(corner, bounds),
    ),
  ];
}

/*
 * Whether a ground-plan point stands under a staged prop's own footprint.
 */
function underFootprint(
  point: IAutoMovieVector3,
  bounds: IAutoMoviePropBox,
): boolean {
  return (
    point.x >= bounds.min.x &&
    point.x <= bounds.max.x &&
    point.z >= bounds.min.z &&
    point.z <= bounds.max.z
  );
}

/*
 * The five ground-plan points a footprint is judged to bear on.
 */
function footprintProbes(bounds: IAutoMoviePropBox): IAutoMovieVector3[] {
  return [
    { x: bounds.min.x, y: 0, z: bounds.min.z },
    { x: bounds.max.x, y: 0, z: bounds.min.z },
    { x: bounds.max.x, y: 0, z: bounds.max.z },
    { x: bounds.min.x, y: 0, z: bounds.max.z },
    {
      x: AutoMovieEngineMath.midpoint(bounds.min.x, bounds.max.x),
      y: 0,
      z: AutoMovieEngineMath.midpoint(bounds.min.z, bounds.max.z),
    },
  ];
}
