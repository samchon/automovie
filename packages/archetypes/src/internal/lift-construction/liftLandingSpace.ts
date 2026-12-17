import {
  AutoMovieCoreRigidTransform,
  AutoMovieCoreTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILiftLandingSpaceResult } from "./ILiftLandingSpaceResult";

/**
 * Describe one docked landing's room and fixed support polygon. The room starts
 * at the sill centre plane, which lets connector admission observe the docked
 * car origin. The feet's support excludes the gap.
 */
export function liftLandingSpace(
  id: string,
  scope: string,
  parent: string,
  sill: IAutoMovieTransform,
  width: number,
  height: number,
  gap: number,
  depth: number,
): ILiftLandingSpaceResult {
  const half: number = width / 2;
  const end: number = gap + depth;
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.preparePoint({
      position: sill.translation,
      rotation: sill.rotation,
    });
  function world(x: number, y: number, z: number): IAutoMovieVector3 {
    return place(AutoMovieCoreVector3.create(x, y, z));
  }
  const center: IAutoMovieVector3 = world(0, height / 2, end / 2);
  const limits: Array<[IAutoMovieVector3, number]> = [
    [AutoMovieCoreTransform.axis(sill, "x"), half],
    [AutoMovieCoreTransform.axis(sill, "y"), height / 2],
    [AutoMovieCoreTransform.axis(sill, "z"), end / 2],
  ];
  return {
    space: {
      id,
      kind: "lift-landing",
      parent,
      cells: [
        {
          id: `${id}/cell`,
          planes: limits.flatMap(
            ([axis, extent]: [IAutoMovieVector3, number]) =>
              [axis, AutoMovieCoreVector3.scale(axis, -1)].map(
                (normal: IAutoMovieVector3) => ({
                  normal,
                  offset: AutoMovieCoreVector3.dot(normal, center) + extent,
                }),
              ),
          ),
        },
      ],
    },
    support: {
      space: id,
      surface: {
        id: `${scope}/${id}/floor`,
        kind: "floor",
        polygon: [
          world(-half, 0, gap),
          world(-half, 0, end),
          world(half, 0, end),
          world(half, 0, gap),
        ],
        anchor: world(0, 0, gap),
      },
    },
  };
}
