import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Go along a line from the point of it that is nearest to the origin. The frame turns with
 * the line by the least turn at each bend and keeps its distance from it.
 */
export function placeOnLine(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  { points, closed }: Extract<IAutoMovieRigSurface, { readonly type: "line" }>,
  along: number,
): IAutoMovieRigidTransform | null {
  const pieces: readonly { readonly from: IAutoMovieVector3; readonly way: IAutoMovieVector3; readonly length: number }[] =
    points.slice(closed ? 0 : 1).map((_, index: number) => {
      const from: IAutoMovieVector3 = points[index]!;
      const step: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        points[(index + 1) % points.length]!,
        from,
      );
      const length: number = AutoMovieGeometryVector3.length(step);
      return { from, length, way: AutoMovieGeometryVector3.scale(step, 1 / length) };
    });
  const whole: number = pieces.reduce(
    (sum: number, { length }): number => sum + length,
    0,
  );
  let near: { readonly piece: number; readonly at: number; readonly distance: number } = {
    piece: 0,
    at: 0,
    distance: Infinity,
  };
  pieces.forEach(({ from, way, length }, piece: number): void => {
    const at: number = Math.min(length, Math.max(0, -AutoMovieGeometryVector3.dot(from, way)));
    const distance: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(from, way, at));
    if (distance < near.distance) near = { piece, at, distance };
  });
  const before: number = pieces.slice(0, near.piece).reduce(
    (sum: number, { length }): number => sum + length,
    near.at,
  );
  if (
    closed === false &&
    AutoMovieGeometryRigReadingOperations.checkNumber(report, segments, along, { least: -before, most: whole - before, unit: "m" }) === false
  )
    return null;
  let left: number = closed ? along % whole : along;
  let { piece, at } = near;
  let turn: IAutoMovieQuaternion = AutoMovieGeometryRigReadingOperations.IDENTITY.rotation;
  const forward: boolean = left > 0;
  for (;;) {
    const { from, way, length } = pieces[piece]!;
    const next: number = piece + (forward ? 1 : -1);
    if (
      (at + left >= 0 &&
      at + left <= length) ||
      (closed === false &&
      pieces[next] === undefined)
    ) {
      const origin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.addScaled(pieces[near.piece]!.from, pieces[near.piece]!.way, near.at),
        -1,
      );
      return {
        position: AutoMovieGeometryVector3.add(
          AutoMovieGeometryVector3.addScaled(from, way, at + left),
          AutoMovieGeometryQuaternion.rotateVector(turn, origin),
        ),
        rotation: turn,
      };
    }
    left -= forward ? length - at : -at;
    piece = (next + pieces.length) % pieces.length;
    at = forward ? 0 : pieces[piece]!.length;
    turn =
      AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryMath.rotationBetween(way, pieces[piece]!.way), turn));
  }
}
