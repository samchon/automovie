import { AutoMovieGeometrySplineCurve } from "@automovie/geometry";
import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkReliefNet,
} from "@automovie/interface";

import { HUMAN_STERNAL_NOTCH_CLEARANCE } from "../../chest/sternal-notch/HUMAN_STERNAL_NOTCH_CLEARANCE";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";

/**
 * The trunk's base surface on a column: the body point at a height and a
 * phase, the section's rings remembered per height so a relief's net reads
 * each ring once.
 *
 * @param col The column.
 * @returns The base surface.
 */
export function humanTrunkFeaturesBaseSurface(
  col: IAutoMovieHumanTrunkColumn.IColumn,
): IAutoMovieHumanTrunkReliefNet.IBase {
  const rings: Map<number, number[]> = new Map();
  function at(y: number, t: number): [number, number, number] {
    let controls: number[] | undefined = rings.get(y);
    if (controls === undefined) {
      controls = humanTrunkRingControls(col.at(y));
      rings.set(y, controls);
    }
    const p: [number, number, number, number] = AutoMovieGeometrySplineCurve.evaluate(
      controls,
      HUMAN_TRUNK_QUADRANT_ORDER,
      t,
    );

    return [p[0], y, p[1]];
  }

  // The windows stay inside the chart's two shared ends: over the crotch
  // ring the legs share, under the neck's ring a clearance below it.
  const bounds: IAutoMovieHumanTrunkReliefNet.IStationBounds = {
    minimum: col.keys[0]!.y,
    maximum: col.keys[col.keys.length - 1]!.y - HUMAN_STERNAL_NOTCH_CLEARANCE,
  };

  return Object.assign(at, { bounds });
}
