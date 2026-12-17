import type {
  IAutoMovieGarmentDart,
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

/**
 * A dart of equal legs about its axis on a level run, or `null` when its mouth
 * leaves the run or the run is not level.
 *
 * GarmentCode d449629979, `pygarment/garmentcode/edge_factory.py`,
 * `EdgeSeqFactory.dart_shape` 313-331: an isosceles triangle of the stated
 * width and depth.
 */
export function foldGarmentDart(
  dart: IAutoMovieGarmentDeclaration.IDart,
  points: readonly IAutoMovieVector2[],
): IAutoMovieGarmentDart | null {
  const start: IAutoMovieVector2 = points[0]!;
  const run: number = points.at(-1)!.x - start.x;
  const level: boolean = points.every((p, i) =>
    p.y === start.y && (i === 0 || (p.x - points[i - 1]!.x) * run > 0));
  const middle: number = (dart.axis - start.x) / run;
  const half: number = dart.intake / 2 / Math.abs(run);
  if (!(level && dart.intake > 0 && dart.depth > 0 &&
      middle - half >= 0 && middle + half <= 1))
    return null;
  return {
    edge: dart.run,
    from: middle - half,
    to: middle + half,
    // The cloth lies to the left of the run.
    apex: { x: dart.axis, y: start.y + Math.sign(run) * dart.depth },
  };
}
