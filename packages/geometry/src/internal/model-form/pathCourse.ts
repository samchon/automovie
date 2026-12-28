import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { ISpatialPathTable } from "../spatial-path/ISpatialPathTable";
import { spanHeading } from "../spatial-path/spanHeading";
import { spatialFrame } from "../spatial-path/spatialFrame";
import { add, addScaled, dot, normalize, subtract } from "../vectors/vector3";
import type { ICourseLine } from "./ICourseLine";
import { trackSegments } from "./trackSegments";

/**
 * Read the sections along a path.
 *
 * Two spans share the section in the plane that halves their turn. No such plane
 * exists where the path turns back on itself, so each of them ends square there.
 */
export function pathCourse(table: ISpatialPathTable): ICourseLine {
  const { cells, ends, length, closed } = table;
  const starts: readonly number[] = [0, ...ends.slice(0, -1)];
  const firstByStart: Map<number, (typeof cells)[number]> = new Map();
  const firstByEnd: Map<number, (typeof cells)[number]> = new Map();
  for (let i: number = 0; i < cells.length; ++i) {
    const cell = cells[i]!;
    if (!firstByStart.has(cell.start)) firstByStart.set(cell.start, cell);
    if (!firstByEnd.has(cell.end)) firstByEnd.set(cell.end, cell);
  }
  /** The direction in which a span starts or ends. */
  const heading = (span: number, share: 0 | 1): IAutoMovieVector3 => {
    const cell =
      share === 0
        ? firstByStart.get(starts[span]!)
        : firstByEnd.get(ends[span]!);
    return spanHeading(cell!.span, share);
  };
  /** How the path turns behind each span, or null where it ends there. */
  const turns: readonly (ITurn | null)[] = ends.map((_, i) => {
    if (!closed && i === ends.length - 1) return null;
    const before: IAutoMovieVector3 = heading(i, 1);
    const on: IAutoMovieVector3 = heading((i + 1) % ends.length, 0);
    return {
      on,
      normal: normalize(add(before, on)),
      lean: Math.sqrt(Math.max(0, (1 + dot(before, on)) / 2)),
    };
  });
  return {
    length,
    closed,
    at: (distance) => spatialFrame(table, distance),
    pieces: ends.map((end, i): ICourseLine.IPiece => {
      const start: number = starts[i]!;
      return {
        start,
        end,
        turnsBack: folds(turns[i]!),
        at: (share) => {
          const turn: ITurn | null | undefined = share === 1
            ? turns[i]
            : share === 0
              ? turns.at(i - 1)
              : null;
          const square: boolean = !turn || folds(turn);
          const frame: IAutoMovieRigidTransform = spatialFrame(
            table,
            share === 1 ? end : start + (end - start) * share,
            share === 1 && square,
          );
          const point = preparePoint(frame);
          const locate = ({ x, y }: IAutoMovieVector2): IAutoMovieVector3 =>
            point({ x, y, z: 0 });
          if (!turn || square) return { centre: frame.position, locate };
          return {
            centre: frame.position,
            locate: (corner) => {
              const place: IAutoMovieVector3 = locate(corner);
              const off: number = dot(
                subtract(place, frame.position),
                turn.normal,
              );
              return addScaled(place, turn.on, -off / turn.lean);
            },
          };
        },
      };
    }),
    cuts: (corners) => {
      const count: number = trackSegments(table, corners);
      return ends.map(() => count);
    },
  };
}

/** The corner between two spans. */
interface ITurn {
  /** The direction behind it. */
  readonly on: IAutoMovieVector3;

  /** Normal of the plane that halves the turn. */
  readonly normal: IAutoMovieVector3;

  /** Cosine of half the turn. */
  readonly lean: number;
}

function folds(turn: ITurn | null): boolean {
  return turn !== null && turn.lean <= UNIT_TOLERANCE;
}
