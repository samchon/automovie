import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPairGate } from "./IPairGate";

/**
 * Metres that a camera placed by `fitPair` travels at most over a span.
 *
 * Its place is the first centre and a multiple of the joining line's length along
 * a direction that is fixed in the frame of the line and the up guide. The line
 * turns by at most the ways of both centres over its length, which cancels
 * against the length of the multiple. The frame turns about the line faster by
 * the inverse sine of the angle between line and guide.
 *
 * @param centres Centres of both regions in the middle of the span.
 * @param ways Metres that no framed point of each region exceeds.
 * @returns Infinity when the line could vanish or fall onto the guide in this
 *   span, so that a shorter one is needed.
 */
export function pairWay(
  centres: readonly [IAutoMovieVector3, IAutoMovieVector3],
  gate: Pick<IPairGate, "angle" | "theta" | "phi" | "up">,
  ways: readonly [number, number],
): number {
  // A centre is taken for each axis alone, so each of its coordinates can follow another point.
  const first: number = Math.sqrt(3) * ways[0];
  const both: number = first + Math.sqrt(3) * ways[1];
  if (both === 0) return 0;
  const { angle, theta, phi, up } = gate;
  const line: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    centres[1],
    centres[0],
  );
  const length: number = AutoMovieGeometryVector3.length(line);
  const least: number = length - both / 2;
  if (least <= 0) return Infinity;
  const sine: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(line, up)) /
    (length * AutoMovieGeometryVector3.length(up)) - both / (2 * least);
  if (sine <= 0) return Infinity;
  const inner: number = Math.PI - angle - theta / 2;
  return first + Math.sin(theta / 2) / Math.sin(angle) * both * (1 + Math.abs(Math.cos(inner)) +
    Math.abs(Math.sin(inner)) * (Math.abs(Math.cos(phi)) / sine +
      Math.abs(Math.sin(phi)) * (1 +
      1 / sine)));
}
