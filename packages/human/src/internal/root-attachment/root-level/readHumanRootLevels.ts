import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftViewFullSource,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type {
  IAutoMovieHumanF1NativeRoot,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeRoot";
import type { IHumanRootLevelField } from "./IHumanRootLevelField";
import { humanRootLevelRadius } from "./humanRootLevelRadius";

/*
 * A qualified elliptic-radius cut on the actual parent source, in its original
 * chart branch.
 */
/**
 * Prepare original reference levels and actual radial derivatives once per
 * original root.
 */
export function readHumanRootLevels(
  input: Pick<IAutoMovieHumanF1NativeRoot.IOriginal, "basis" | "metric" | "loop" | "count">,
  reader: Pick<IAutoMovieLoftViewFullSource.IReader, "jet">,
  charts: readonly (readonly [number, number])[],
  points: readonly AutoMovieVector3Tuple[],
): IAutoMovieHumanF1NativeRoot.ILevelOriginal {
  const metric: IAutoMovieHumanF1NativeRoot.IOriginalMetric = input.metric;
  const field: IHumanRootLevelField = humanRootLevelRadius(
    input.basis,
    metric.depth,
    metric.breadth,
  );
  const levels: number[] = points.map(field.value);
  const derivatives: IAutoMovieHumanF1NativeRoot.ILevelOriginal["derivatives"] =
    charts.map(
      (
        at: readonly [number, number],
        k: number,
      ): IAutoMovieHumanF1NativeRoot.ILevelOriginal["derivatives"][number] => {
        const sampled: ReturnType<typeof reader.jet> = reader.jet(at[0], at[1]);
        if (!sampled.success) return sampled;
        const jet: IAutoMovieSolidSurface.IJet = sampled.value;
        const c: number = (2 * Math.PI * k) / input.count;
        const ray: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
          AutoMovieGeometrySolidVector.scale(
            jet.u,
            input.loop.semi.stationMetres * 1000 * Math.cos(c),
          ),
          AutoMovieGeometrySolidVector.scale(
            jet.v,
            input.loop.sense * input.loop.semi.phaseRadians * Math.sin(c),
          ),
        );
        return {
          ...sampled,
          value: AutoMovieGeometrySolidVector.dot(field.gradient(points[k]!), ray),
        };
      },
    );
  return { metric, levels, derivatives };
}
