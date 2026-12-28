import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import type { tautHumanShoulder } from "./tautHumanShoulder";

type Point = AutoMovieVector3Tuple;

/**
 * Let the trunk run on under the taut skin of the shoulder, over the blade and the latissimus behind and the pectoral in front.
 *
 * Its own section falls back round the ribs before it reaches the arm, and the root of the arm would have to stand in for the blade and the
 * chest wall and end there with an edge. So each point of the trunk moves out along its ray up to the skin that `tautHumanShoulder` lays from
 * the trunk to the deltoid. The breasts ride on it.
 *
 * @param taut The skin to the left arm. A trunk has one half and its reflection, so it serves both.
 */
export function shoulderHumanTrunk(
  trunk: IHumanTrunk, wall: readHumanShoulderWall.IWall, { way, weight }: Pick<tautHumanShoulder.ITaut, "way" | "weight">,
): shoulderHumanTrunk.IShouldered {
  const { over: _own, ...tube } = trunk.tube;
  const lift = ({ skin, ribs, out }: readHumanShoulderWall.IPoint): Point => {
    // The right half reads its reflection.
    const reflect = ([x, y, z]: Point): Point => [out[0] < 0 ? -x : x, y, z];
    const [from, ray] = [reflect(ribs), reflect(out)];
    const far: number = way(from, ray);
    return far > 0 ? V.add(skin, V.scale(out, far * weight(V.add(from, V.scale(ray, far))))) : skin;
  };
  return {
    trunk: {
      ...trunk,
      tube: {
        ...tube,
        at: (place, turn) => (place <= wall.chest ? tube.at(place, turn) : lift(readHumanShoulderWall.at(tube, tube.frame(place), place, turn))),
      },
    },
    columns: wall.columns.map((column) => column.map(lift)),
  };
}

export namespace shoulderHumanTrunk {
  /** The trunk as the drawing reads it. Its own section no longer tells how far a point lies over the skin. */
  export type IDrawn = Omit<IHumanTrunk, "tube"> & { readonly tube: Omit<IHumanLimbTube, "over"> };

  export interface IShouldered {
    readonly trunk: IDrawn;
    /** Its skin in the columns of the wall. */
    readonly columns: readonly (readonly Point[])[];
  }
}
