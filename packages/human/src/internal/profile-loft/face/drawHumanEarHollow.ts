import {
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { smoothHumanShare } from "../limb/smoothHumanShare";
import type { IHumanEar } from "./IHumanEar";
import { rootHumanEar } from "./rootHumanEar";

/**
 * Draw the hollow that the left ear leaves in the head, for the concha lies
 * deeper than the skin of the head would run there. The hollow stays inside the
 * shell of the auricle, so the ear covers all of its walls.
 */
export function drawHumanEarHollow(
  ear: IHumanEar,
): AutoMovieGeometryLoftAssembly.ISketch {
  const { middle, narrow } = ear;
  const columns: readonly (readonly AutoMovieVector3Tuple[])[] = Array.from({ length: POINTS }, (
    _,
    i,
  ) => {
    const turn: number = i / POINTS;
    const [foot, rim, behind, edge] = [ear.foot(turn), ear.rim(turn), ear.behind(turn), ear.edge(turn)];
    const way: AutoMovieVector3Tuple = V.sub(rim, middle);
    const outward: AutoMovieVector3Tuple = V.unit([way[0], way[1], 0]) ?? [1, 0, 0];
    const far = (point: AutoMovieVector3Tuple): number => V.dot(outward, V.sub(point, middle));
    // At the back the shell is thinner than the hollow keeps away, so it runs halfway in it.
    // Where the auricle grows out of the head it widens, but never before the auricle itself does.
    const root: number = Math.min(ear.rooted(turn), rootHumanEar(turn, ear.rooted(turn), "head"));
    // On the head the auricle reaches under the skin before its edge, and the hollow stays inside that.
    const cover: number = far(rim) + COVER * Math.max(0, far(edge) - far(rim));
    const wall = (point: AutoMovieVector3Tuple): number => {
      const shell: number = far(behind) - narrow * (behind[2] - point[2]);
      const half: number = Math.min(far(point) + ASIDE, (far(point) + shell) / 2);
      // Under an overhanging wall it runs halfway to the edge, never along the wall itself.
      const kept: number = Math.max((far(point) + far(edge)) / 2, cover);
      return half + root * (Math.min(far(point) + ASIDE, kept) - half);
    };
    const at = (reach: number, out: number): AutoMovieVector3Tuple => [middle[0] + reach * outward[0], middle[1] + reach * outward[1], out];
    const over: number = smoothHumanShare((ear.head(foot[0], foot[1]) - foot[2] + CLEAR) / CLEAR);
    const low: number = Math.min(middle[2], foot[2]) - over * UNDER;
    return [
      at(0.5 * wall(foot), low), at(0.85 * wall(foot), low), at(wall(foot), foot[2]), at(wall(rim), rim[2]),
      at(wall(rim), rim[2] + OPEN), at(0.5 * wall(rim), rim[2] + OPEN),
    ];
  });
  const mean = (k: number): AutoMovieVector3Tuple =>
    ear.place([
      middle[0],
      middle[1],
      columns.reduce((sum, column) => sum + column[k]![2], 0) / columns.length,
    ]);
  return {
    detail: DETAIL,
    rows: columns[0]!.map((_, k) =>
      columns.map((column) => ear.place(column[k]!)),
    ),
    start: mean(0),
    end: mean(5),
  };
}
const DETAIL: number = 1.9;
/** Points of a sketch round the ear. */
const POINTS: number = 48;
/**
 * The hollow lies this far under the floor of the concha and outside its wall, so
 * the two skins do not pass into each other. Where the head's skin runs over this
 * way under the floor, nothing is taken from it. Millimetres.
 */
const UNDER: number = 6;
const CLEAR: number = 3;
const ASIDE: number = 5.5;
/** Share of the way from the rim to the edge that the auricle covers on the head. */
const COVER: number = 0.6;

/** It is open this far over the rim of the concha, in millimetres. */
const OPEN: number = 12;
