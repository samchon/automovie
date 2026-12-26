import type { IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations";
import { roundSegments } from "../model-form/roundSegments";
import { equals, normalize, scale, subtract } from "../vectors/vector3";
import { normalizationScale } from "../vectors/vector3/normalizationScale";
import type { IHangingSpan } from "./IHangingSpan";
import type { ILaidLine } from "./ILaidLine";
import type { ILineSpan } from "./ILineSpan";
import type { ILineStop } from "./ILineStop";
import type { ITautLine } from "./ITautLine";
import { hangSpan } from "./hangSpan";
import { tautLine } from "./tautLine";

/**
 * Lay a line along its stops, tight or hanging.
 *
 * What it is longer than its tight path hangs in the free stretches that `hangs` counts
 * from the first end, or in all of them, shared by their length. The places at which it
 * touches a body stay those of the tight line.
 *
 * @param length Its length, metres, or `null` for one that is always tight.
 * @param within Greatest distance of a drawn edge from the line, metres.
 * @param weigh Include the chords used to distribute mass at rest.
 */
export function layLine(
  stops: readonly ILineStop[], length: number | null, within: number, hangs?: readonly number[],
  weigh: boolean = false,
): ILaidLine {
  const { length: taut, pieces }: ITautLine = tautLine(stops);
  const free = pieces.filter((piece): piece is ILineSpan => piece.type === "span");
  const named = hangs ? free.filter((span, i) => hangs.includes(i) && span.length > 0) : free;
  const loose: ReadonlySet<object> = new Set(named.length > 0 ? named : free);
  const share: number = free.reduce((sum, span) => sum + (loose.has(span) ? span.length : 0), 0);
  const more: number = length !== null && length > taut && share > 0 ? length - taut : 0;
  const points: IAutoMovieVector3[] = [free[0]!.from];
  let bars: IAutoMovieVector3[] | undefined;
  const ways: IAutoMovieVector3[] = [];
  for (const piece of pieces) {
    if (piece.type === "contact") {
      if (piece.turn > 0) {
        const degrees: number = piece.turn * (180 / Math.PI);
        if (weigh) {
          // A drawing outside the arc must not add mass to the line. Only
          // assembly needs its straight bars between points on the curve.
          bars ??= points.slice();
          const chords: number = roundSegments(piece.length / piece.turn, degrees, { within });
          for (let i: number = 1; i < chords; ++i) append(bars, piece.at(i / chords));
        }
        // Consecutive tangents meet on the angle bisector at r / cos(half turn).
        // Keep the axial rise linear, including on the two end half-edges.
        const count: number = roundSegments(piece.radius, degrees, { within, touch: "face" });
        const radius: number = piece.radius / cosBinary64(piece.turn / (2 * count));
        for (let i: number = 0; i < count; ++i) append(points, piece.at((i + 0.5) / count, radius));
      }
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
  return { taut, points, bars, from: ways[0] ?? NOWHERE, to: ways.at(-1) ?? NOWHERE };

  /** Add a corner, unless the line has not left the last one. */
  function push(point: IAutoMovieVector3): void {
    append(points, point);
    if (bars) append(bars, point);
  }

  function append(path: IAutoMovieVector3[], point: IAutoMovieVector3): void {
    if (!equals(path.at(-1)!, point)) path.push(point);
  }
}

/** The direction of a line without a length. */
const NOWHERE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
