import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";
/**
 * Perimeter of the convex hull of a radial function about the origin: what
 * a tape measures round a section, bridging its hollows.
 *
 * @param radii Radii at uniform polar angles.
 */
export function humanPolarSectionGirth(radii: readonly number[]): number {
  const points: [number, number][] = radii.map(
    (r: number, j: number): [number, number] => {
      const t: number = (2 * Math.PI * j) / radii.length;
      return [r * Math.cos(t), r * Math.sin(t)];
    },
  );
  return AutoMovieGeometryPlanarHull.preparePerimeter(0, 1)(points);
}
