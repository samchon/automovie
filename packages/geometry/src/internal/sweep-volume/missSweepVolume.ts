import type { IAutoMovieGeometryError } from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";

/**
 * Name a volume at rest that no scale of the joints brings back.
 *
 * @param path What was to keep its volume.
 * @param share The nearest volume over the volume at rest.
 */
export function missSweepVolume(
  path: string,
  share: number,
): IAutoMovieGeometryError {
  return missGeometry(
    "construction",
    `no scale of its joints keeps the volume of the posed sweep; the nearest gives ${share} of the volume at rest`,
    {
      path,
      value: share,
      expected: "A posed volume equal to the volume at rest.",
      fix: "Bend the sweep less, give it more joint stations or leave its volume free.",
    },
  );
}
