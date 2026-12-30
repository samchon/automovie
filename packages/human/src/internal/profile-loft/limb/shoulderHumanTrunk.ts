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
 * the trunk to the deltoid. The shoulder and breast share this support.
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
    const neg: boolean = out[0] < 0;
    const fx: number = neg ? -ribs[0] : ribs[0];
    const fy: number = ribs[1];
    const fz: number = ribs[2];
    const rx: number = neg ? -out[0] : out[0];
    const ry: number = out[1];
    const rz: number = out[2];
    const far: number = way([fx, fy, fz], [rx, ry, rz]);
    if (far <= 0) return skin;
    let move: number = far * weight([fx + rx * far, fy + ry * far, fz + rz * far]);
    // The fitted projection already covers the rib wall. Continue the
    // larger of the two supports, with a tangent transition across the
    // uncovered part, so the deltoid cannot lift the bust a second time.
    if (skin !== ribs && move > 0) {
      const projection: number = (skin[0] - ribs[0]) * out[0] +
        (skin[1] - ribs[1]) * out[1] + (skin[2] - ribs[2]) * out[2];
      // ESTIMATE. A quadratic tangent to both profiles over one lift
      // of travel, centred on their crossing.
      if (projection >= 1.5 * move) return skin;
      const free: number = 1.5 * move - projection;
      move = projection <= move / 2 ? move - projection : free * free / (2 * move);
    }
    return move === 0 ? skin : [skin[0] + out[0] * move, skin[1] + out[1] * move, skin[2] + out[2] * move];
  };
  // The isolated trunk draws the same shoulder without seating an arm.
  // Only the seat needs the columns of the widened wall.
  let columns: shoulderHumanTrunk.IShouldered["columns"] | undefined;
  let other: shoulderHumanTrunk.IShouldered["right"];
  // The two rows on and below the chest are fixed on the trunk loft.
  // Keep them fixed in both shoulder cuts as well. Each side then
  // takes its exposed surface from the same wall used by its arm.
  const carried = (support: Skin) => wall.columns.map((column) => column.map((point, i) =>
    wall.places && wall.places[i]! <= wall.chest ? point.skin : lift(point, support)));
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
      columns ??= left ? carried(left) : [];
      return columns;
    },
    get right() {
      if (!right || right === left) return undefined;
      other ??= carried(right);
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
