import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { prepareHumanJointStations } from "../../kinematics/path-runs/prepareHumanJointStations";
import type { HumanToeSketch } from "./HumanToeSketch";
import type { IHumanDistalSection } from "./IHumanDistalSection";
import { buildHumanDigitWall } from "./buildHumanDigitWall";

/**
 * The toe hinge carries both the sections and the pole. Signed contacts
 * wind from dorsal to positive flank, plantar and negative flank. Convert
 * them to the digit solver's caliper readings before estimating tip taper.
 */
export function buildHumanToeSketches(
  path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves">,
  rows: readonly HumanToeSketch[],
  poleOffsetMm: number,
): ReturnType<typeof buildHumanDigitWall> {
  if (path.centres.length !== 3)
    throw new Error("Toe sketches require a single interphalangeal hinge.");
  const station = prepareHumanJointStations(path, { hinge: 1 });
  // Work in the fitted tape's hundredths of a millimetre. Half-division
  // centres then recover the signed contacts exactly after conversion.
  const point = ([u, v]: HumanToeSketch[1]): HumanToeSketch[1] => [Math.round(100 * u), Math.round(100 * v)];
  return buildHumanDigitWall(
    rows.map((row: HumanToeSketch): IHumanDistalSection => {
      const [offset, dorsal, plus, plantar, minus, shoulders, medians] = row;
      const front = point(dorsal);
      const positive = point(plus);
      const back = point(plantar);
      const negative = point(minus);
      const u = (front[0] + back[0]) / 2;
      const v = (positive[1] + negative[1]) / 2;
      return {
        stationMm: station("hinge", offset),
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
    station("hinge", poleOffsetMm),
    100,
  );
}
