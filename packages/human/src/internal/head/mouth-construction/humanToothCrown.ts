import { AutoMovieGeometrySolidVector, AutoMovieGeometryViewAxis } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineRange,
  IAutoMovieHumanToothPlacement,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_CROWN_SAMPLES } from "./HUMAN_CROWN_SAMPLES";
import { HUMAN_MOUTH_ROUNDED_END } from "./HUMAN_MOUTH_ROUNDED_END";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanMouthOutline } from "./humanMouthOutline";
import { humanToothCrownRows } from "./humanToothCrownRows";

/**
 * One tooth's closed crown: a loft along its axis from a root's stub in the
 * gum, through the neck, to its edge or cusps.
 *
 * Gray 1918, XI.2a, describes the neck, crown and incisal edge or cusps
 * (docs/sources/birkholz-2013-vocal-tract.md).
 * The held sections use the Wheeler dimensions, with a cervical edge at the
 * gum as in the CC0 MakeHuman teeth (docs/sources/makehuman-oral-proxies.md).
 * The mesiodistal width is the crown's widest, so the front outlines declare
 * it as their range: the loft between held sections never passes the contact
 * the arch gives it (`humanMouthArchPlace`). Past the law's
 * last share the edge closes to a point, and below the neck the root's stub
 * closes at the gingiva's centre (`HUMAN_MOUTH_PRIOR_GINGIVA`), each as a
 * rounded end (`HUMAN_MOUTH_ROUNDED_END`).
 *
 * @param tooth The tooth's placement.
 * @param crown The tooth's frame and held sections.
 * @param step Largest station step of the loft, mm.
 * @returns The crown's view part, named `mouth.tooth.<tooth name>`.
 */
export function humanToothCrown(
  tooth: IAutoMovieHumanToothPlacement,
  crown: IHumanToothCrownSections,
  step: number,
): IAutoMovieViewPart {
  const stub: number = HUMAN_MOUTH_PRIOR_GINGIVA / 2;
  const height: number = tooth.crown.height;

  // Held sections `(station, half width, labial, lingual)` from the neck to
  // the rounded tip, the station from the stub's end.
  const held: [number, number, number, number][] = humanToothCrownRows(crown, height).map(
    (
      [above, half, labial, lingual]: [number, number, number, number],
    ): [number, number, number, number] => [
      stub + above,
      half,
      labial,
      lingual,
    ],
  );
  const first: [number, number, number, number] = held[0]!;
  const edge: number = stub + height;
  const rows: [number, number, number, number][] = [
    [0, 0, 0, 0],
    ...HUMAN_MOUTH_ROUNDED_END.map((
      [share, reach]: readonly [number, number],
    ): [number, number, number, number] =>
      scaled(first, share * stub, reach),
    ),
    ...held,
    [edge, 0, 0, 0],
  ];
  const name: string = `mouth.tooth.${tooth.name}`;

  // From the neck to the section past the contacts, where the arch bounds
  // every held section by a plane it shares with a neighbour
  // (`humanMouthArchCrownSpan`), the sections between keep the held ones'
  // shape: a natural cubic leaving the rounded root's end level rang past the
  // straight taper by a tenth of a millimetre across the cervical third. The
  // contacts' width is the widest, so its slope there is zero.
  const neck: number = 1 + HUMAN_MOUTH_ROUNDED_END.length;
  const widest: number = crown.held.reduce(
    (best: number, row: [number, number, number, number], i: number): number =>
      row[1] > crown.held[best]![1] ? i : best,
    0,
  );
  function outline(
    read: (row: [number, number, number, number]) => number,
    range?: IAutoMovieConstructionOutlineRange,
  ): IAutoMovieViewPart.IOutline {
    return {
      ...humanMouthOutline(
        name,
        rows.map((row: [number, number, number, number]): [number, number] => [row[0], read(row)]),
        [neck, neck + widest + 1],
      ),
      ...(range === undefined ? {} : { range }),
    };
  }
  const half: number = tooth.crown.width / 2;
  const count: number = Math.max(2, Math.ceil(edge / step));
  return {
    name,
    axis: AutoMovieGeometryViewAxis.straight(
      AutoMovieGeometrySolidVector.sub(
        [...tooth.neck] as AutoMovieVector3Tuple,
        AutoMovieGeometrySolidVector.scale(crown.axis, stub),
      ),
      crown.u,
      crown.v,
    ),
    stations: Array.from(
      { length: count + 1 },
      (_: unknown, i: number): number => i === count ? edge : (edge * i) / count,
    ),
    front: {
      positive: outline((row) => row[1], { minimum: null, maximum: half }),
      negative: outline((row) => -row[1], { minimum: -half, maximum: null }),
    },
    side: {
      positive: outline((row) => row[2]),
      negative: outline((row) => -row[3]),
    },
    fullness: { kind: "shoulder", shoulder: outline(() => crown.shoulder) },
    pole: "both",
    order: 16,
    samples: HUMAN_CROWN_SAMPLES,
  };
}

function scaled(
  row: readonly [number, number, number, number],
  station: number,
  share: number,
): [number, number, number, number] {
  return [station, row[1] * share, row[2] * share, row[3] * share];
}
