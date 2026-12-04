import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { IAutoMovieHumanF1NativeRoot, IAutoMovieLoftViewFullSource, IAutoMovieSolidSurface } from "@automovie/interface";

import type { V } from "./V";
import type { IField } from "./IField";
import { radius } from "./radius";

/*
 * A qualified elliptic-radius cut on the actual parent source, in its original
 * chart branch.
 */
/*
 * Prepare original reference levels and actual radial derivatives once per
 * original root.
 */
export function readOriginalHumanF1RootLevels(
  input: IAutoMovieHumanF1NativeRoot.IOriginal,
  reader: IAutoMovieLoftViewFullSource.IReader,
  charts: readonly (readonly [number, number])[],
  points: readonly V[],
): IAutoMovieHumanF1NativeRoot.ILevelOriginal {
  const metric: Metric | undefined = input.metric;
  if (metric === undefined)
    throw new Error(
      "root elliptic level requires its explicit material-site calipers",
    );
  const field: IField = radius(input.basis, metric.depth, metric.breadth);
  const levels: number[] = points.map(field.value);
  const derivatives: (number | null)[] = [];
  const unavailable: (string | null)[] = [];
  charts.forEach((at: readonly [number, number], k: number): void => {
    try {
      const jet: IAutoMovieSolidSurface.IJet = reader.jet(at[0], at[1]);
      const c: number = (2 * Math.PI * k) / input.count;
      const ray: V = AutoMovieEngineSolidVector.add(
        AutoMovieEngineSolidVector.scale(
          jet.u,
          input.loop.semi.stationMetres * 1000 * Math.cos(c),
        ),
        AutoMovieEngineSolidVector.scale(
          jet.v,
          input.loop.sense * input.loop.semi.phaseRadians * Math.sin(c),
        ),
      );
      derivatives.push(
        AutoMovieEngineSolidVector.dot(field.gradient(points[k]!), ray),
      );
      unavailable.push(null);
    } catch (error: unknown) {
      derivatives.push(null);
      unavailable.push(error instanceof Error ? error.message : String(error));
    }
  });
  return { metric, levels, derivatives, unavailable };
}

/*
 * The explicitly supplied original bare calipers and their material site.
 */
type Metric = NonNullable<IAutoMovieHumanF1NativeRoot.IOriginal["metric"]>;
