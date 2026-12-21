import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanPathRunsJoints } from "../../kinematics/path-runs/humanPathRunsJoints";
import type { IHumanDistalSection } from "./IHumanDistalSection";
import { buildHumanDigitWall } from "./buildHumanDigitWall";

type Point = readonly [u: number, v: number];
type Four = readonly [number, number, number, number];
type Sketch = readonly [
  distanceMm: number,
  dorsal: Point, positive: Point, plantar: Point, negative: Point,
  ...arcs: [shoulders: Four] | [shoulders: readonly [...Four, ...Four], medians: Four],
];

/**
 * The toe hinge carries both the sections and the pole. Signed contacts
 * wind from dorsal to positive flank, plantar and negative flank. Convert
 * them to the digit solver's caliper readings before estimating tip taper.
 */
export function buildHumanToeSketches(
  path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves">,
  rows: readonly Sketch[],
  poleOffsetMm: number,
): ReturnType<typeof buildHumanDigitWall> {
  if (path.centres.length !== 3)
    throw new Error("Toe sketches require a single interphalangeal hinge.");
  const hinge = humanPathRunsJoints(path.centres, path.halves)[1]!;
  const origin = Math.round(100 * hinge);
  const station = (offset: number): number =>
    (origin + Math.round(100 * offset)) / 100;
  // Work in the fitted tape's hundredths of a millimetre. Half-division
  // centres then recover the signed contacts exactly after conversion.
  const point = ([u, v]: Point): Point => [Math.round(100 * u), Math.round(100 * v)];
  return buildHumanDigitWall(
    rows.map((row: Sketch): IHumanDistalSection => {
      const [offset, dorsal, plus, plantar, minus, shoulders, medians] = row;
      const front = point(dorsal);
      const positive = point(plus);
      const back = point(plantar);
      const negative = point(minus);
      const u = (front[0] + back[0]) / 2;
      const v = (positive[1] + negative[1]) / 2;
      return {
        stationMm: station(offset),
        depth: front[0] - back[0],
        breadth: positive[1] - negative[1],
        centre: [u, v],
        contour: {
          contacts: [front[1] - v, positive[0] - u, back[1] - v, negative[0] - u],
          shoulders,
          medians,
        },
      };
    }),
    station(poleOffsetMm),
    100,
  );
}
