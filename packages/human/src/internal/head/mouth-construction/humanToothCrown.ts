import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineViewAxis,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_ROUNDED_END } from "./HUMAN_MOUTH_ROUNDED_END";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * One tooth's closed crown: a loft along its axis from a root's stub in the
 * gum, through the neck, to its edge or cusps.
 *
 * Gray 1918, XI.2a, describes the neck, crown and incisal edge or cusps
 * (docs/sources/birkholz-2013-vocal-tract.md).
 * The held sections are the crown's (`humanToothCrownSections`): its kind's
 * law on the tooth's Wheeler width and depth from the neck. Past the law's
 * last share the edge closes to a point, and below the neck the root's stub
 * closes over the gingiva's height (`HUMAN_MOUTH_PRIOR_GINGIVA`), each as a
 * rounded end (`HUMAN_MOUTH_ROUNDED_END`).
 *
 * @param tooth The tooth's placement.
 * @param step Largest station step of the loft, mm.
 * @returns The crown's view part, named `mouth.tooth.<tooth name>`.
 */
export function humanToothCrown(
  tooth: IAutoMovieHumanToothPlacement,
  step: number,
): IAutoMovieViewPart {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  const stub: number = HUMAN_MOUTH_PRIOR_GINGIVA;
  const height: number = tooth.crown.height;

  // Held sections `(station, half width, labial, lingual)` from the neck to
  // the law's last share, the station from the stub's end.
  const held: [number, number, number, number][] = crown.held.map(
    ([above, half, labial, lingual]): [number, number, number, number] => [
      stub + above,
      half,
      labial,
      lingual,
    ],
  );
  const first: [number, number, number, number] = held[0]!;
  const last: [number, number, number, number] = held.at(-1)!;
  const edge: number = stub + height;
  const rows: [number, number, number, number][] = [
    [0, 0, 0, 0],
    ...HUMAN_MOUTH_ROUNDED_END.map(([share, reach]): [number, number, number, number] =>
      scaled(first, share * stub, reach),
    ),
    ...held,
    ...[...HUMAN_MOUTH_ROUNDED_END].reverse().map(([share, reach]): [number, number, number, number] =>
      scaled(last, edge - share * (edge - last[0]), reach),
    ),
    [edge, 0, 0, 0],
  ];
  const name: string = `mouth.tooth.${tooth.name}`;
  function outline(read: (row: [number, number, number, number]) => number): IAutoMovieViewPart.IOutline {
    return {
      knots: rows.map(
        (row, i: number): IAutoMovieViewPart.IKnot => ({
          site: `${name}.${i}`,
          station: row[0],
          value: read(row),
        }),
      ),
    };
  }
  const count: number = Math.max(2, Math.ceil(edge / step));
  return {
    name,
    axis: AutoMovieEngineViewAxis.straight(
      AutoMovieEngineSolidVector.sub(
        [...tooth.neck] as AutoMovieVector3Tuple,
        AutoMovieEngineSolidVector.scale(crown.axis, stub),
      ),
      crown.u,
      crown.v,
    ),
    stations: Array.from(
      { length: count + 1 },
      (_: unknown, i: number): number => i === count ? edge : (edge * i) / count,
    ),
    front: {
      positive: outline((row) => row[1]),
      negative: outline((row) => -row[1]),
    },
    side: {
      positive: outline((row) => row[2]),
      negative: outline((row) => -row[3]),
    },
    fullness: { kind: "shoulder", shoulder: outline(() => crown.shoulder) },
    pole: "both",
    order: 16,
    samples: 64,
  };
}

function scaled(
  row: readonly [number, number, number, number],
  station: number,
  share: number,
): [number, number, number, number] {
  return [station, row[1] * share, row[2] * share, row[3] * share];
}
