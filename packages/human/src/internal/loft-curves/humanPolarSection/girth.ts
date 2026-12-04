import { AutoMovieEnginePlanarHull } from "@automovie/engine";

export function girth(radii: readonly number[]): number {
  const points: [number, number][] = radii.map(
    (r: number, j: number): [number, number] => {
      const t: number = (2 * Math.PI * j) / radii.length;
      return [r * Math.cos(t), r * Math.sin(t)];
    },
  );
  return AutoMovieEnginePlanarHull.preparePerimeter(0, 1)(points);
}
