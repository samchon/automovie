import {
  AutoMovieGeometrySolidVector as V,
  AutoMovieGeometryUnitStepOperations as U,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanEar } from "./IHumanEar";
import { rootHumanEar } from "./rootHumanEar";

const DETAIL: number = 1.9;
/** Points of a sketch round the ear. */
const POINTS: number = 48;
/**
 * The hollow lies this far under the floor of the concha and outside its wall, so
 * the two skins do not pass into each other. Where the head's skin runs over this
 * way under the floor, nothing is taken from it. These ways are shares of the
 * breadth of the ear's plate.
 */
const UNDER: number = 0.1734;
const CLEAR: number = 0.0867;
const ASIDE: number = 0.159;
/** Share of the way from the rim to the edge that the auricle covers on the head. */
const COVER: number = 0.3;
/** It is open this far over the rim of the concha, as a share of that breadth. */
const OPEN: number = 0.3468;

/**
 * Draw the hollow that the left ear leaves in the head, for the concha lies
 * deeper than the skin of the head would run there. The hollow stays inside the
 * shell of the auricle, so the ear covers all of its walls.
 */
export function drawHumanEarHollow(ear: IHumanEar): AutoMovieGeometryLoftAssembly.ISketch {
  const { middle, narrow, wide } = ear;
  const aside: number = ASIDE * wide;
  const open: number = OPEN * wide;
  const columns: readonly (readonly AutoMovieVector3Tuple[])[] = Array.from({ length: POINTS }, (_, i) => {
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
    const wall = (point: AutoMovieVector3Tuple, z: number = point[2]): number => {
      const shell: number = far(behind) - narrow * (behind[2] - z);
      const half: number = Math.min(far(point) + aside, (far(point) + shell) / 2);
      // Under an overhanging wall it runs a third of the way to the edge, never along the wall itself.
      const kept: number = Math.max((2 * far(point) + far(edge)) / 3, cover);
      // Stay strictly inside the auricle's tapered back shell at height `z` so the ear covers every wall of its hollow.
      const bound: number = shell + root * (Math.max(shell, kept) - shell);
      const ceiling: number = Math.max(0, bound - 0.1 * aside);
      const raw: number = half + root * (Math.min(far(point) + aside, kept) - half);
      return Math.min(ceiling, Math.max(Math.min(0.05 * aside, ceiling), raw));
    };
    const at = (reach: number, out: number): AutoMovieVector3Tuple => [middle[0] + reach * outward[0], middle[1] + reach * outward[1], out];
    const over: number = U.smoothstepBetween(0, 1, (ear.head(foot[0], foot[1]) - foot[2]) / (CLEAR * wide) + 1);
    const low: number = Math.min(middle[2], foot[2]) - over * UNDER * wide;
    return [
      at(0.5 * wall(foot, low), low), at(0.85 * wall(foot, low), low), at(wall(foot, foot[2]), foot[2]), at(wall(rim, rim[2]), rim[2]),
      at(wall(rim, rim[2]), rim[2] + open), at(0.5 * wall(rim, rim[2]), rim[2] + open),
    ];
  });
  const mean = (k: number): AutoMovieVector3Tuple =>
    ear.place([middle[0], middle[1], columns.reduce((sum, column) => sum + column[k]![2], 0) / columns.length]);
  return {
    detail: DETAIL,
    rows: columns[0]!.map((_, k) => columns.map((column) => ear.place(column[k]!))),
    start: mean(0), end: mean(5),
  };
}
