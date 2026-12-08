import type { IAutoMovieHumanPolarSection } from "@automovie/interface";

/** Area centroid and equivalent radius of a closed polygon `[x, z]`. */
export function humanPolarSectionMeasure(
  polygon: IAutoMovieHumanPolarSection.MeasurePolygon,
): IAutoMovieHumanPolarSection.ISection {
  let area: number = 0;
  let cx: number = 0;
  let cz: number = 0;
  polygon.forEach((a: readonly [number, number], i: number): void => {
    const b: readonly [number, number] = polygon[(i + 1) % polygon.length]!;
    const cross: number = a[0] * b[1] - b[0] * a[1];
    area += cross;
    cx += (a[0] + b[0]) * cross;
    cz += (a[1] + b[1]) * cross;
  });
  return {
    centre: [cx / (3 * area), cz / (3 * area)],
    radius: Math.sqrt(Math.abs(area / 2) / Math.PI),
  };
}
