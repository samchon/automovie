import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkReliefNet } from "@automovie/interface";
import { AutoMovieHumanSternalNotch } from "../../../generation/AutoMovieHumanSternalNotch";
import { AutoMovieHumanTrunkQuadrant } from "../../../generation/AutoMovieHumanTrunkQuadrant";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

export function baseSurface(
  col: IAutoMovieHumanTrunkColumn.IColumn,
): IAutoMovieHumanTrunkReliefNet.IBase {
  const rings: Map<number, number[]> = new Map();
  function at(y: number, t: number): [number, number, number] {
    let controls: number[] | undefined = rings.get(y);
    if (controls === undefined) {
      controls = AutoMovieHumanTrunkRing.controls(col.at(y));
      rings.set(y, controls);
    }
    const p: [number, number, number, number] = AutoMovieEngineSplineCurve.evaluate(
      controls,
      AutoMovieHumanTrunkQuadrant.ORDER,
      t,
    );

    return [p[0], y, p[1]];
  }

  // The windows stay inside the chart's two shared ends: over the crotch
  // ring the legs share, under the neck's ring a clearance below it.
  const bounds: IAutoMovieHumanTrunkReliefNet.IStationBounds = {
    minimum: col.keys[0]!.y,
    maximum: col.keys[col.keys.length - 1]!.y - AutoMovieHumanSternalNotch.CLEARANCE,
  };

  return Object.assign(at, { bounds });
}
