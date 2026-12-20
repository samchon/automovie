import {
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanKnuckleSection,
} from "@automovie/interface";

/**
 * Measure a mesh's knuckle section.
 *
 * @param positions Flat vertex positions, mm.
 * @param indices Flat triangle indices.
 * @param mcps Knuckles II, III and V.
 * @param centre The wrist centre.
 */
export function humanKnuckleSectionMeasure(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  mcps: IAutoMovieHumanKnuckleSection.MeasureMcps,
  centre: AutoMovieVector3Tuple,
): IAutoMovieHumanKnuckleSection.IMeasure {
  const [two, three, five] = mcps;
  const middle: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    AutoMovieGeometrySolidVector.add(two, five),
    0.5,
  );
  const axis: AutoMovieVector3Tuple = unit(
    AutoMovieGeometrySolidVector.sub(three, centre),
  );
  const line: AutoMovieVector3Tuple = unit(
    AutoMovieGeometrySolidVector.sub(five, two),
  );
  const normal: AutoMovieVector3Tuple = unit(
    AutoMovieGeometrySolidVector.sub(
      axis,
      AutoMovieGeometrySolidVector.scale(
        line,
        AutoMovieGeometrySolidVector.dot(axis, line),
      ),
    ),
  );
  const other: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    normal,
    line,
  );
  function point(v: number): AutoMovieVector3Tuple {
    return [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
  }
  const points: [number, number][] = [];
  // Every triangle edge the plane crosses gives one section point; the
  // plane through the knuckles meets only the palm and its webs here, so no
  // component needs choosing.
  for (let t: number = 0; t < indices.length / 3; t++)
    for (let e: number = 0; e < 3; e++) {
      const p: AutoMovieVector3Tuple = point(indices[3 * t + e]!);
      const q: AutoMovieVector3Tuple = point(indices[3 * t + ((e + 1) % 3)]!);
      const fp: number = AutoMovieGeometrySolidVector.dot(
        AutoMovieGeometrySolidVector.sub(p, middle),
        normal,
      );
      const fq: number = AutoMovieGeometrySolidVector.dot(
        AutoMovieGeometrySolidVector.sub(q, middle),
        normal,
      );
      if (fp === fq || fp * fq > 0) continue;
      const x: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        AutoMovieGeometrySolidVector.add(
          p,
          AutoMovieGeometrySolidVector.scale(
            AutoMovieGeometrySolidVector.sub(q, p),
            fp / (fp - fq),
          ),
        ),
        middle,
      );
      points.push([
        AutoMovieGeometrySolidVector.dot(x, line),
        AutoMovieGeometrySolidVector.dot(x, other),
      ]);
    }
  if (points.length < 3)
    throw new Error("The knuckles' plane misses the hand's skin");
  const along: number[] = points.map((p: [number, number]): number => p[0]);
  return {
    breadth: Math.max(...along) - Math.min(...along),
    girth: AutoMovieGeometryPlanarHull.preparePerimeter(0, 1)(points),
  };
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  // A zero vector stays zero.
  return AutoMovieGeometrySolidVector.unit(a) ?? [0, 0, 0];
}
