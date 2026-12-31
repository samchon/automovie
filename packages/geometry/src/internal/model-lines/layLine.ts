import type { IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations";
import { roundSegments } from "../model-form/roundSegments";
import { equals, normalize, scale, subtract } from "../vectors/vector3";
import { normalizationScale } from "../vectors/vector3/normalizationScale";
import type { ILaidLine } from "./ILaidLine";
import type { ILineContact } from "./ILineContact";
import type { ILineCourse } from "./ILineCourse";
import type { ILineStop } from "./ILineStop";
import { layCourse } from "./layCourse";

/**
 * Draw a line along its stops, tight or hanging, as {@link layCourse} lays it.
 *
 * @param length Its length, metres, or `null` for one that is always tight.
 * @param within Greatest distance of a drawn edge from the line, metres.
 * @param weigh Include the chords used to distribute mass at rest.
 */
export function layLine(
  stops: readonly ILineStop[], length: number | null, within: number, hangs?: readonly number[],
  weigh: boolean = false,
): ILaidLine {
  const { taut, pieces }: ILineCourse = layCourse(stops, length, within, hangs);
  const points: IAutoMovieVector3[] = [stops[0]!.at];
  let bars: IAutoMovieVector3[] | undefined;
  let from: IAutoMovieVector3 | undefined;
  let to: IAutoMovieVector3 = NOWHERE;
  let lastArc: ILineContact | undefined;
  for (const piece of pieces) {
    if (piece.type === "contact") contact(piece);
    else if (piece.type === "hanging") {
      const { span } = piece;
      span.points.forEach(push);
      from ??= span.from;
      to = span.to;
      lastArc = undefined;
    } else if (piece.length > 0) {
      const way: IAutoMovieVector3 = subtract(piece.to, piece.from);
      const unit: IAutoMovieVector3 = normalizationScale(way)
        ? normalize(way)
        : scale(way, 1 / piece.length);
      push(piece.to);
      from ??= unit;
      to = unit;
      lastArc = undefined;
    }
  }
  return {
    taut,
    points,
    bars,
    from: from ?? NOWHERE,
    to: lastArc?.tangent(1) ?? to,
  };

  function contact(piece: ILineContact): void {
    if (piece.turn > 0) {
      // A held end on the guide has no free stretch to give it a direction.
      from ??= piece.tangent(0);
      lastArc = piece;
      const degrees: number = piece.turn * (180 / Math.PI);
      if (weigh) {
        // A drawing outside the arc must not add mass to the line. Only
        // assembly needs its straight bars between points on the curve.
        bars ??= points.slice();
        const chords: number = roundSegments(
          piece.length / piece.turn,
          degrees,
          { within },
        );
        for (let i: number = 1; i < chords; ++i)
          append(bars, piece.at(i / chords));
      }
      // Consecutive tangents meet on the angle bisector at r / cos(half turn).
      // Keep the axial rise linear, including on the two end half-edges.
      const count: number = roundSegments(piece.radius, degrees, {
        within,
        touch: "face",
      });
      const radius: number = piece.radius /
        cosBinary64(piece.turn / (2 * count));
      for (let i: number = 0; i < count; ++i)
        append(points, piece.at((i + 0.5) / count, radius));
    }
    push(piece.to);
  }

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
