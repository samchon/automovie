import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { prepareHumanJointStations } from "../../kinematics/path-runs/prepareHumanJointStations";
import type { HumanJointSketch } from "./HumanJointSketch";
import type { IHumanMeasuredArcPair } from "./IHumanMeasuredArcPair";
import type { IHumanMeasuredMatch } from "./IHumanMeasuredMatch";
import { buildHumanMeasuredWall } from "./buildHumanMeasuredWall";

/**
 * Place the four signed contacts and four arc pairs in the reference
 * joint chart. The turn centres are arclengths on the rounded path.
 * Both the station datum and local readings use hundredths of a mm.
 */
export function buildHumanJointSketches<Datum extends string>(
  rows: readonly HumanJointSketch<Datum>[],
  path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves">,
  datumIndices: Readonly<Record<Datum, number>>,
  match?: IHumanMeasuredMatch,
): ReturnType<typeof buildHumanMeasuredWall> {
  const station = prepareHumanJointStations(path, datumIndices);
  function arc(index: 6 | 7 | 8 | 9): IHumanMeasuredArcPair {
    return {
      source: "spline",
      median: rows.map((row) => row[index][0]),
      axial: rows.map((row) => row[index][1]),
      lateral: rows.map((row) => row[index][2]),
    };
  }
  return buildHumanMeasuredWall({
    match,
    stations: rows.map(([datum, distance]) => station(datum, distance)),
    front: rows.map((row) => row[2][0]),
    back: rows.map((row) => row[4][0]),
    offsets: {
      front: rows.map((row) => row[2][1]),
      back: rows.map((row) => row[4][1]),
    },
    positive: {
      contact: rows.map((row) => row[3][0]),
      reach: rows.map((row) => row[3][1]),
      front: arc(6), back: arc(7),
    },
    negative: {
      contact: rows.map((row) => row[5][0]),
      reach: rows.map((row) => -row[5][1]),
      front: arc(9), back: arc(8),
    },
  });
}
