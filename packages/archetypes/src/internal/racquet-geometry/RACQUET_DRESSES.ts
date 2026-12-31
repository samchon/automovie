import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { carvedForm } from "../detail-forms/carvedForm";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { woundGrip } from "../sport-implements/woundGrip";

/** How far the corners of eight flats stand out, a share of the way to the flats. */
const CORNER = 1.0824;

/** How often the grip goes round the handle. */
const TURNS = 14;

/** Eight flats from a flared butt cap up, under a strip wound round them edge over edge. */
const BEVELLED: IDetailForm.Dress = ribbedForm(8, [[0.5, 1]], ([
  [0, 1.04], [0.012, 1.12], [0.05, 1.12], [0.1, 1.02],
  ...Array.from({ length: TURNS }, (_, turn) =>
    [
      [sum<never>(0.12, quotient<never>(scaled<never>(0.84, turn), TURNS)), 1],
      [sum<never>(0.12, quotient<never>(scaled<never>(0.84, sum<never>(turn, 0.94)), TURNS)), 0.955],
    ] as const).flat(),
  [0.962, 1.03], [1, 1.03],
] as const).map(([at, share]) => {
  const radius = scaled<never>(share, CORNER);
  return [at, radius, radius] as const;
}));

/** Two wooden scales of a bat: flatter than wide, flared toward the butt and swelling under the palm. */
const SCALES: IDetailForm.Dress = carvedForm("y", [
  [0, 0.925, 1.08, 2.6],
  [0.02, 1, 1.14, 2.6],
  [0.14, 0.975, 1.04, 2.6],
  [0.45, 0.975, 0.94, 2.6],
  [0.75, 0.95, 0.88, 2.6],
  [0.94, 0.925, 0.88, 2.6],
  [1, 0.775, 0.8, 2.6],
]);

/** Which form draws each part of the rackets by their build, of the shuttlecock and of the table. */
export const RACQUET_DRESSES = {
  strung: [[/^handle$/, BEVELLED]],
  blade: [[/^handle$/, SCALES]],
  core: [[/^handle$/, woundGrip(12)]],
  shuttlecock: [[/^cork$/, turnedForm([
    [0, 0], [0.26, 0, 0.034], [0.5, 0, 0.134], [0.71, 0, 0.294], [0.87, 0, 0.5], [0.97, 0, 0.75], [1, 0, 1],
    // A tape runs round the cork where the feathers are set into it.
    [1, 0.72], [1.03, 0.73], [1.03, 0.93], [1, 0.94], [1, 0.97], [0.95, 1],
  ])]],
  tableTennisTable: [
    [/^top$/, APPARATUS_DRESSES.sheetY], [/^post-/, ROUND_DRESSES.bar], [/^clamp-/, APPARATUS_DRESSES.sheetY], [/^leg-/, APPARATUS_DRESSES.tubeY],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
