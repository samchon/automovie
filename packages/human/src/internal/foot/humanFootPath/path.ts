import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanFootPath, IAutoMovieHumanFootSurface } from "@automovie/interface";

export function path(
  address: IAutoMovieHumanFootPath.IAddress,
  phases: number[],
  scale: number,
): IAutoMovieHumanFootSurface.IPath {
  const points: AutoMovieVector3Tuple[] = AutoMovieEngineLoftChain.ring(
    address.chain,
    address.station,
    phases,
  ).map(
    (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
      point[0] * scale,
      point[1] * scale,
      point[2] * scale,
    ],
  );
  const centre: AutoMovieVector3Tuple = AutoMovieEngineLoftChain.axis(
    address.chain,
    address.station,
  ).map((value: number): number => value * scale) as AutoMovieVector3Tuple;
  const frame: ReturnType<typeof AutoMovieEngineLoftChain.frame> = AutoMovieEngineLoftChain.frame(
    address.chain,
    address.station,
  );
  const u: number[] = points.map((point: AutoMovieVector3Tuple): number =>
    dot(sub(point, centre), frame.u),
  );
  const v: number[] = points.map((point: AutoMovieVector3Tuple): number =>
    dot(sub(point, centre), frame.v),
  );
  const lengths: number[] = points.map(
    (point: AutoMovieVector3Tuple, index: number): number =>
      Math.hypot(...sub(points[(index + 1) % points.length]!, point)),
  );
  const total: number = lengths.reduce(
    (sum: number, length: number): number => sum + length,
    0,
  );
  if (
    total <= 0 ||
    !points.every((point: AutoMovieVector3Tuple): boolean =>
      point.every((value: number): boolean => Math.abs(value) !== Infinity),
    )
  )
    throw new Error("Foot source path is collapsed or overflowed");
  let travelled: number = 0;
  const coordinates: number[] = lengths.map((length: number): number => {
    const value: number = (2 * Math.PI * travelled) / total;
    travelled += length;
    return value;
  });
  return {
    chain: address.chain.name as IAutoMovieHumanFootSurface.Chain,
    stationMm: address.station,
    centre,
    depth: Math.max(...u) - Math.min(...u),
    breadth: Math.max(...v) - Math.min(...v),
    points,
    sourcePhases: [...phases],
    displayCoordinates: coordinates,
  };
}

/*
 * Physical vector difference for the retained display samples.
 */
function sub(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

/*
 * Euclidean projection onto the source frame's unit direction.
 */
function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
