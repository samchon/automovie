import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieMotionSpatialPath,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { coursePath } from "../model-runtime/coursePath";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { spatialPathTable } from "../spatial-path/spatialPathTable";
import type { ICourseLine } from "./ICourseLine";
import { pathCourse } from "./pathCourse";
import { roundSegments } from "./roundSegments";

/** Read the line an outline runs along: straights and arcs in a plane, or a path through points. */
export function readCourse(
  { along, segments }: Pick<IAutoMovieModelShapeExtrusion.ICourse, "along" | "segments">,
): ICourseLine {
  if (
    segments !== undefined &&
    !(Number.isSafeInteger(segments) &&
    segments > 0)
  )
    throw new RangeError("A course needs a whole number of straight lengths");
  const line: ICourseLine = "pieces" in along
    ? readPieces(along)
    : readPath(along);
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
      way += "radius" in piece
        ? (piece.radius * Math.abs(piece.turn) * Math.PI) / 180
        : piece.length;
      const end: number = way;


      return {
        start,
        end,
        turnsBack: false,
        at: (share) => {
          const frame: IAutoMovieRigidTransform = at(wayAt(start, end, share));
          const locate = preparePoint(frame);
          return { centre: frame.position, locate: ({ x, y }) => locate({ x, y, z: 0 }) };
        },
      };
    }),
    // A corner beside the line runs on a circle about the same middle.
    cuts: (corners) => {
      let maxAbsX: number | undefined;
      return pieces.map((piece): number => {
        if (!("radius" in piece)) return 1;
        if (maxAbsX === undefined) {
          maxAbsX = -Infinity;
          for (let i: number = 0; i < corners.length; ++i) {
            const ax: number = Math.abs(corners[i]!.x);
            if (ax > maxAbsX) maxAbsX = ax;
          }
        }
        return roundSegments(piece.radius + maxAbsX, Math.abs(piece.turn));
      });
    },
  };
}

function readPath(path: IAutoMovieMotionSpatialPath): ICourseLine {
  const table = spatialPathTable(path);
  if (!table) throw new RangeError("Invalid path or guide of a course");
  return pathCourse(table);
}

function wayAt(start: number, end: number, share: number): number {
  return share === 1 ? end : start + (end - start) * share;
}
