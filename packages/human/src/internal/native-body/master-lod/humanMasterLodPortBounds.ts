import {
  AutoMovieGeometryConstructionPortField,
  AutoMovieGeometryNaturalSpline,
} from "@automovie/geometry";
import type {
  IAutoMovieConstructionPortLoop,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

/** Bound the continuous port in placed station metres, including its shear. */
export function humanMasterLodPortBounds(
  loop: IAutoMovieConstructionPortLoop,
): [number, number] {
  const reach: number = loop.shape === undefined
    ? 1
    : AutoMovieGeometryConstructionPortField.periodic(loop.shape).bounds[1];
  const radius: number = reach * loop.semi.stationMetres;
  if (!(Number.isFinite(radius) && radius > 0))
    throw new Error("Invalid port station radius");
  const from: number = loop.centre.station - radius;
  const to: number = loop.centre.station + radius;
  const bend: number[] | undefined = loop.bend;
  if (bend === undefined) return [from, to];
  if (bend.length < 2)
    throw new Error("A port bend needs at least two offsets");

  // Derived from the port's natural cubic in phase shares. Each span lies
  // inside its Bezier control hull. The inner controls are a third of the
  // span along the endpoint tangents. Outside the knots the bend is linear.
  const third: number = 2 / (3 * (bend.length - 1));
  const extension: number = Math.max(0, reach - 1);
  const knots: number[] = bend.map((_: number, i: number): number =>
    -1 + (2 * i) / (bend.length - 1),
  );
  const spline: IAutoMovieNaturalCubicSpline =
    AutoMovieGeometryNaturalSpline.create(knots, bend);
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const [i, value] of bend.entries()) {
    const slope: number = AutoMovieGeometryNaturalSpline.derivative(
      spline,
      knots[i]!,
    )[0];
    const left: number = value - slope * (i === 0 ? extension : third);
    const right: number = value +
      slope * (i === bend.length - 1 ? extension : third);
    low = Math.min(low, value, left, right);
    high = Math.max(high, value, left, right);
  }
  return [from + low, to + high];
}
