import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import type { tautHumanShoulder } from "./tautHumanShoulder";

type Point = AutoMovieVector3Tuple;
type Skin = Pick<tautHumanShoulder.ITaut, "base" | "way" | "weight">;

/**
 * Let the trunk run on under the taut skin of the shoulder, over the blade and the latissimus behind and the pectoral in front.
 *
 * Its own section falls back round the ribs before it reaches the arm, and the root of the arm would have to stand in for the blade and the
 * chest wall and end there with an edge. So each point of the trunk moves out along its ray up to the skin that `tautHumanShoulder` lays from
 * the trunk to the deltoid. The breasts ride on it.
 *
 * @param left Skin of the left shoulder, where it can be joined.
 * @param right Omitted for a reflected arm, null for an independent arm without a join.
 */
export function shoulderHumanTrunk(
  trunk: IHumanTrunk, wall: readHumanShoulderWall.IWall, left: Skin | undefined, right: Skin | null = left ?? null,
): shoulderHumanTrunk.IShouldered {
  const { over: _own, ...tube } = trunk.tube;
  const lift = ({ skin, ribs, out }: readHumanShoulderWall.IPoint, cover: Skin | null | undefined): Point => {
    // Above the cap, adjacent cuts of the tapering neck straddle the
    // point. Clipping their travel separately adds a ridge at each cut.
    if (!cover || ribs[1] >= cover.base) return skin;
    const { way, weight } = cover;
    // The right half reads its reflection.
    const reflect = ([x, y, z]: Point): Point => [out[0] < 0 ? -x : x, y, z];
    const [from, ray] = [reflect(ribs), reflect(out)];
    const far: number = way(from, ray);
    return far > 0 ? V.add(skin, V.scale(out, far * weight(V.add(from, V.scale(ray, far))))) : skin;
  };
  // The isolated trunk draws the same shoulder without seating an arm.
  // Only the seat needs the columns of the widened wall.
  let columns: shoulderHumanTrunk.IShouldered["columns"] | undefined;
  let other: shoulderHumanTrunk.IShouldered["right"];
  return {
    trunk: {
      ...trunk,
      tube: {
        ...tube,
        ...(right !== left && { separateAbove: wall.chest }),
        at: (place, turn) => {
          if (place <= wall.chest) return tube.at(place, turn);
          const point = readHumanShoulderWall.at(tube, tube.frame(place), place, turn);
          return lift(point, point.out[0] < 0 ? right : left);
        },
      },
    },
    get columns() {
      columns ??= left ? wall.columns.map((column) => column.map((point) => lift(point, left))) : [];
      return columns;
    },
    get right() {
      if (!right || right === left) return undefined;
      other ??= wall.columns.map((column) => column.map((point) => lift(point, right)));
      return other;
    },
  };
}

export namespace shoulderHumanTrunk {
  /** The trunk as the drawing reads it. Its own section no longer tells how far a point lies over the skin. */
  export type IDrawn = Omit<IHumanTrunk, "tube"> & {
    readonly tube: Omit<IHumanLimbTube, "over"> & { readonly separateAbove?: number };
  };

  export interface IShouldered {
    readonly trunk: IDrawn;
    /** Its skin in the columns of the wall. */
    readonly columns: readonly (readonly Point[])[];
    readonly right: readonly (readonly Point[])[] | undefined;
  }
}
