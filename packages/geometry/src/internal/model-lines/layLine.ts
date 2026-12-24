import type { IAutoMovieVector3 } from "@automovie/interface";

import { roundSegments } from "../model-form/roundSegments";
import { equals, normalize, scale, subtract } from "../vectors/vector3";
import { normalizationScale } from "../vectors/vector3/normalizationScale";
import type { ILineSpan } from "./ILineSpan";
import type { ILineStop } from "./ILineStop";
import { type IHangingSpan, hangSpan } from "./hangSpan";
import { type ITautLine, tautLine } from "./tautLine";

/** A line as it lies. */
export interface ILaidLine {
  /** Length of the tight line, metres. */
  readonly taut: number;

  /** Corners of the drawn line, both ends included. */
  readonly points: readonly IAutoMovieVector3[];

  /** Unit direction in which it leaves its first end. */
  readonly from: IAutoMovieVector3;

  /** Unit direction in which it meets its last one. */
  readonly to: IAutoMovieVector3;
}

/**
 * Lay a line along its stops, tight or hanging.
 *
 * What it is longer than its tight path hangs in the free stretches that `hangs` counts
 * from the first end, or in all of them, shared by their length. The places at which it
 * touches a body stay those of the tight line.
 *
 * @param length Its length, metres, or `null` for one that is always tight.
 * @param within Greatest distance of a drawn chord from the line, metres.
 */
export function layLine(
  stops: readonly ILineStop[], length: number | null, within: number, hangs?: readonly number[],
): ILaidLine {
  const { length: taut, pieces }: ITautLine = tautLine(stops);
  const free = pieces.filter((piece): piece is ILineSpan => piece.type === "span");
  const named = hangs ? free.filter((span, i) => hangs.includes(i) && span.length > 0) : free;
  const loose: ReadonlySet<object> = new Set(named.length > 0 ? named : free);
  const share: number = free.reduce((sum, span) => sum + (loose.has(span) ? span.length : 0), 0);
  const more: number = length !== null && length > taut && share > 0 ? length - taut : 0;
  const points: IAutoMovieVector3[] = [free[0]!.from];
  const ways: IAutoMovieVector3[] = [];
  for (const piece of pieces) {
    if (piece.type === "contact") {
      const count: number = roundSegments(
        piece.length / (piece.turn || 1), piece.turn * (180 / Math.PI), { within },
      );
      for (let i: number = 1; i < count; ++i) push(piece.at(i / count));
      push(piece.to);
    } else if (piece.length > 0) {
      if (more > 0 && loose.has(piece)) {
        const hung: IHangingSpan = hangSpan(piece.from, piece.to, piece.length * (1 + more / share), within);
        hung.points.forEach(push);
        ways.push(hung.from, hung.to);
      } else {
        const way: IAutoMovieVector3 = subtract(piece.to, piece.from);
        const unit: IAutoMovieVector3 = normalizationScale(way) ? normalize(way) : scale(way, 1 / piece.length);
        push(piece.to);
        ways.push(unit, unit);
      }
    }
  }
  return { taut, points, from: ways[0] ?? NOWHERE, to: ways.at(-1) ?? NOWHERE };

  /** Add a corner, unless the line has not left the last one. */
  function push(point: IAutoMovieVector3): void {
    if (!equals(points.at(-1)!, point)) points.push(point);
  }
}

/** The direction of a line without a length. */
const NOWHERE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
