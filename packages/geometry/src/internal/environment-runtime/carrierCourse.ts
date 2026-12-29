import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieMotionSpatialPath,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform";
import type { ISpatialPathTable } from "../spatial-path/ISpatialPathTable";
import { spatialFrame } from "../spatial-path/spatialFrame";
import { spatialPathTable } from "../spatial-path/spatialPathTable";
import * as V from "../vectors/vector3";
import type { ICarrierCourse } from "./ICarrierCourse";
import { environmentFrame } from "./environmentFrame";
import { uprightFrame } from "./uprightFrame";

/** Read the way of a carrier, or `null` where it leads nowhere. */
export function carrierCourse(
  { way, level }: Pick<IAutoMovieEnvironmentCarrier, "way" | "level">,
): ICarrierCourse | null {
  if ("direction" in way) {
    if (V.length(way.direction) <= 0) return null;
    const along: IAutoMovieVector3 = V.normalize(way.direction);
    const straight = (from: number, to: number): IAutoMovieMotionSpatialPath => ({
      join: "straight",
      points: [V.scale(along, from), V.scale(along, to)],
    });
    const unit: ISpatialPathTable | null = spatialPathTable(straight(0, 1));
    if (!unit) return null;
    const { rotation } = spatialFrame(unit, 0);
    return {
      length: null,
      closed: false,
      frame: (distance) => ({ position: V.scale(along, distance), rotation }),
      car: (distance) => environmentFrame(V.scale(along, distance)),
      nearest: (place, carried) => V.dot(V.subtract(place, carried), along),
      lay: (from, to) => {
        const path: IAutoMovieMotionSpatialPath = straight(from, to);
        return { path, table: spatialPathTable(path)!, start: from };
      },
    };
  }
  const table: ISpatialPathTable | null = spatialPathTable(way);
  if (!table) return null;
  const frame = (distance: number): IAutoMovieRigidTransform => spatialFrame(
    table,
    distance,
  );
  const car = (distance: number, coming: boolean = false): IAutoMovieRigidTransform => {
    const pose = spatialFrame(table, distance, coming);
    return level ? uprightFrame(pose) : pose;
  };
  return {
    length: table.length,
    closed: table.closed,
    frame,
    car,
    nearest: (place, carried) => {
      let best: number = 0;
      let least: number = Infinity;
      for (const { start, end } of table.cells) {
        const a: IAutoMovieVector3 = preparePoint(car(start))(carried);
        const chord: IAutoMovieVector3 = V.subtract(
          preparePoint(car(end, true))(carried),
          a,
        );
        const square: number = V.dot(chord, chord);
        const share: number = square > 0
          ? Math.min(
              1,
              Math.max(0, V.dot(V.subtract(place, a), chord) / square),
            )
          : 0;
        // A knot belongs to its outgoing frame. Test attainable positions,
        // including the incoming side when the projection reaches the cut.
        const at: number = share === 1 ? end : start + (end - start) * share;
        const consider = (distance: number, point: IAutoMovieVector3): void => {
          const away: number = V.distance(place, point);
          if (away < least) {
            least = away;
            best = distance;
          }
        };
        consider(start, a);
        if (at > start) consider(at, preparePoint(car(at))(carried));
        if (at === end && (end < table.length || table.closed)) {
          const inside: number = end - Math.max(Number.MIN_VALUE, end * Number.EPSILON);
          if (inside > start) consider(inside, preparePoint(car(inside))(carried));
        }
      }
      return best;
    },
    lay: () => ({ path: way, table, start: 0 }),
  };
}
