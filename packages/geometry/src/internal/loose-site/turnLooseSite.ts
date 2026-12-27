import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { rotateVector } from "../rotation/quaternion";
import type { ILooseSite } from "./ILooseSite";
import type { ILooseSiteTurns } from "./ILooseSiteTurns";
import { fitLooseSurface } from "./fitLooseSurface";
import { sumPoints } from "./sumPoints";
import { turnLooseCord } from "./turnLooseCord";

/**
 * Differentiate the orientation of a loose site at its current world points.
 *
 * A sheet or volume follows its points alone. A cord also takes twist from
 * the root. Request only the root for loads carried by the body.
 *
 * @returns `null` when no single orientation is nearest.
 */
export function turnLooseSite(
  site: ILooseSite,
  places: Float64Array,
  rotation: IAutoMovieQuaternion,
  demand: "all" | "root",
): ILooseSiteTurns | null {
  const { tangent }: ILooseSite = site;
  const unit: number = AutoMovieGeometryQuaternion.DEG2RAD;
  if (!tangent) {
    const fit: ReturnType<typeof fitLooseSurface> = fitLooseSurface(
      places,
      site.rest,
    );
    if (!fit) return null;
    return {
      points: demand === "root"
        ? []
        : Array.from(site.points, (_: number, index: number): number[] =>
            columns(fit.point(index), unit),
          ),
      root: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    };
  }
  const cord: ReturnType<typeof turnLooseCord> = turnLooseCord(
    rotateVector(rotation, sumPoints(site.rest, tangent)),
    sumPoints(places, tangent),
  );
  if (!cord) return null;
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const root: number[] = columns(
    (axis: number): IAutoMovieVector3 => cord.spin(still, basis(axis, unit)),
    1,
  );
  if (demand === "root") return { points: [], root };
  // Use the largest share for the unit response, then distribute by linearity.
  const best: number = tangent.reduce(
    (at: number, share: number, i: number): number =>
      Math.abs(share) > Math.abs(tangent[at]!) ? i : at,
    0,
  );
  const lead: number = tangent[best]!;
  const whole: number[] = columns(
    (axis: number): IAutoMovieVector3 => cord.spin(basis(axis, lead), still),
    unit,
  );
  return {
    points: Array.from(tangent, (share: number): number[] =>
      whole.map((value: number): number => value * share / lead),
    ),
    root,
  };
}

function basis(axis: number, size: number): IAutoMovieVector3 {
  return {
    x: axis === 0 ? size : 0,
    y: axis === 1 ? size : 0,
    z: axis === 2 ? size : 0,
  };
}

function columns(
  read: (axis: number) => IAutoMovieVector3,
  unit: number,
): number[] {
  const a: IAutoMovieVector3 = read(0);
  const b: IAutoMovieVector3 = read(1);
  const c: IAutoMovieVector3 = read(2);
  // Keep the conversions of the angular velocity returned by placeLooseSite.
  const degrees: number = 1 / AutoMovieGeometryQuaternion.DEG2RAD;
  return [a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z].map(
    (value: number): number => unit * (value * degrees),
  );
}
