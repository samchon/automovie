import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { prepareHumanJointStations } from "../../kinematics/path-runs/prepareHumanJointStations";
import type { HumanToeSketch } from "./HumanToeSketch";
import type { IHumanDistalSection } from "./IHumanDistalSection";
import { buildHumanDigitWall } from "./buildHumanDigitWall";
import { humanDistalCalipers } from "./humanDistalCalipers";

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
  return buildHumanDigitWall(
    rows.map((row: HumanToeSketch): IHumanDistalSection => ({
      stationMm: station("hinge", row[0]), ...humanDistalCalipers(row),
    })),
    station("hinge", poleOffsetMm),
    100,
  );
}
