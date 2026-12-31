import { AutoMovieGeometrySolidVector } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { findRowByPlace } from "../shared-topology/findRowByPlace";
import type { IHumanJoinSite } from "./IHumanJoinSite";
import { humanJoinSite } from "./humanJoinSite";
import { humanSkinGenerator } from "./humanSkinGenerator";

/**
 * Follow the exposed crest of the roll in the same order as the plate.
 * The diametrically opposite samples give the placed plate normal even
 * when the plate tilts. Both buried ends return to the auricle itself.
 */
export function traceHumanHelixJoin(
  ear: IHumanSkinSketch, helix: IHumanSkinSketch, columns: Float64Array, right: boolean,
): (IHumanJoinSite | undefined)[] {
  const turns = helix.helixTurns;
  if (!turns) return Array.from(columns, () => undefined);
  const crest = humanSkinGenerator(helix, helix.rows[0]!.length / 2);
  const inside = humanSkinGenerator(helix, 0);
  return Array.from(columns, (column) => {
    const turn = column / ear.rows[0]!.length;
    if (turn < turns[0]! || turn > turns.at(-1)!) return undefined;
    // Alignment queries every source ray, including added plate knots.
    const station = findRowByPlace(turns, turn);
    const point = crest(station);
    const axis = AutoMovieGeometrySolidVector.sub(point, inside(station));
    const plate = humanSkinGenerator(ear, column);
    // The two rounded corners at the medial and lateral sides of the
    // helix contain the outer envelope, including the rooted margin.
    for (let row = 20; row < 28; ++row)
      if (AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, plate(row)), axis) <= 0) return undefined;
    return humanJoinSite(helix, point, station, 0.5, right);
  });
}
