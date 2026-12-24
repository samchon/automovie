import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieMotionSpatialPath,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { coursePath } from "../model-runtime/coursePath";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { spatialPathTable } from "../spatial-path/spatialPathTable";
import type { ICourseLine } from "./ICourseLine";
import type { IPathCourse } from "./IPathCourse";
import { pathCourse } from "./pathCourse";
import { roundSegments } from "./roundSegments";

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
  const course: IPathCourse = pathCourse(table);
  if (course.back !== null)
    throw new RangeError(`The course doubles back at ${course.back} m`);
  return course;
}

function wayAt(start: number, end: number, share: number): number {
  return share === 1 ? end : start + (end - start) * share;
}
