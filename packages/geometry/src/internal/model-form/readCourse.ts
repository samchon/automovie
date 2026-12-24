import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieMotionSpatialPath,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { coursePath } from "../model-runtime/coursePath";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { spanDerivative } from "../spatial-path/spanDerivative";
import { spatialFrame } from "../spatial-path/spatialFrame";
import { spatialPathTable } from "../spatial-path/spatialPathTable";
import { add, addScaled, dot, normalize, subtract } from "../vectors/vector3";
import type { ICourseLine } from "./ICourseLine";
import { roundSegments } from "./roundSegments";
import { trackSegments } from "./trackSegments";

/** Read the line an outline runs along: straights and arcs in a plane, or a path through points. */
export function readCourse(
  { along, segments }: Pick<IAutoMovieModelShapeExtrusion.ICourse, "along" | "segments">,
): ICourseLine {
  if (segments !== undefined && !(Number.isSafeInteger(segments) && segments > 0))
    throw new RangeError("A course needs a whole number of straight lengths");
  const line: ICourseLine = "pieces" in along ? readPieces(along) : readPath(along);
  return segments === undefined
    ? line
    : { ...line, cuts: () => line.pieces.map(() => segments) };
}

function readPieces(
  { pieces, closed }: IAutoMovieModelShapeExtrusion.IPieces,
): ICourseLine {
  const path = coursePath({ type: "path", pieces, ...(closed && { closed }) });
  const at = (distance: number): IAutoMovieRigidTransform => {
    const { translation, rotation } = path.at(distance);
    return { position: translation, rotation };
  };
  let way: number = 0;
  return {
    length: path.length,
    closed: path.closed,
    at,
    pieces: pieces.map((piece): ICourseLine.IPiece => {
      const start: number = way;
      const end: number = way += "radius" in piece
        ? (piece.radius * Math.abs(piece.turn) * Math.PI) / 180
        : piece.length;
      return {
        start,
        end,
        at: (share) => {
          const frame: IAutoMovieRigidTransform = at(wayAt(start, end, share));
          const locate = preparePoint(frame);
          return { centre: frame.position, locate: ({ x, y }) => locate({ x, y, z: 0 }) };
        },
      };
    }),
    // A corner beside the line runs on a circle about the same middle.
    cuts: (corners) => pieces.map((piece): number => "radius" in piece
      ? roundSegments(
          piece.radius + Math.max(...corners.map(({ x }) => Math.abs(x))),
          Math.abs(piece.turn),
        )
      : 1),
  };
}

function readPath(path: IAutoMovieMotionSpatialPath): ICourseLine {
  const table = spatialPathTable(path);
  if (!table) throw new RangeError("Invalid path or guide of a course");
  const { cells, ends, length, closed } = table;
  const starts: readonly number[] = [0, ...ends.slice(0, -1)];
  /** The direction in which a piece starts or ends. */
  const heading = (piece: number, share: 0 | 1): IAutoMovieVector3 => {
    const cell = share === 0
      ? cells.find(({ start }) => start === starts[piece])
      : cells.find(({ end }) => end === ends[piece]);
    return normalize(spanDerivative(cell!.span, share));
  };
  return {
    length,
    closed,
    at: (distance) => spatialFrame(table, distance),
    pieces: ends.map((end, i): ICourseLine.IPiece => ({
      start: starts[i]!,
      end,
      at: (share) => {
        const frame: IAutoMovieRigidTransform = spatialFrame(table, wayAt(starts[i]!, end, share));
        const point = preparePoint(frame);
        const locate = ({ x, y }: IAutoMovieVector2): IAutoMovieVector3 => point({ x, y, z: 0 });
        const before: number = share === 0 ? i - 1 : i;
        if ((share !== 0 && share !== 1) || (!closed && (before < 0 || before === ends.length - 1)))
          return { centre: frame.position, locate };
        const on: IAutoMovieVector3 = heading((before + 1) % ends.length, 0);
        const normal: IAutoMovieVector3 = normalize(
          add(heading((before + ends.length) % ends.length, 1), on),
        );
        const lean: number = dot(on, normal);
        if (!(lean > 0)) throw new RangeError(`The course doubles back at ${end} m`);
        return {
          centre: frame.position,
          locate: (corner) => {
            const square: IAutoMovieVector3 = locate(corner);
            return addScaled(square, on, -dot(subtract(square, frame.position), normal) / lean);
          },
        };
      },
    })),
    cuts: (corners) => {
      const count: number = trackSegments(table, corners);
      return ends.map(() => count);
    },
  };
}

function wayAt(start: number, end: number, share: number): number {
  return share === 1 ? end : start + (end - start) * share;
}
