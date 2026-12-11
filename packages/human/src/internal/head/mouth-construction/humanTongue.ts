import { AutoMovieEngineViewParallelAxis } from "@automovie/engine";
import type {
  IAutoMovieHumanTongueRest,
  IAutoMovieResult,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_TONGUE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import type { IHumanMouthTongueLaw } from "../mouth-prior/IHumanMouthTongueLaw";
import { HUMAN_MOUTH_ROUNDED_END } from "./HUMAN_MOUTH_ROUNDED_END";
import { humanMouthOutline } from "./humanMouthOutline";
import { humanMouthTaperedEnd } from "./humanMouthTaperedEnd";
import { humanTongueOutline } from "./humanTongueOutline";

/**
 * The tongue at rest: one closed loft along its length from its root to its
 * tip.
 *
 * Its form is VocalTractLab's tongue (read as an algorithm): the dorsum at the
 * midline is its outline of the body's ellipse, the blade and the tip circle
 * (`VocalTract::calcTongue`, `humanTongueOutline`), and its width reaches
 * sideways only as far as it stays inside the teeth, as its ribs do
 * (`VocalTract::calcTongueRibs`).
 *
 * The sections lie in parallel planes square to the length (+X), as the tongue
 * law (`HUMAN_MOUTH_PRIOR_TONGUE`) reads them, their chart `u` lateral (+Z)
 * and `v` up (+Y). Each plane's origin sits on the midline at the section's
 * widest level (`IHumanMouthTongueLaw.centre`), so the sides touch where it is
 * widest while the planes never tilt with that level: a tangent-square axis
 * through levels that rise and fall turns sharper than the sections are deep
 * and folds them. The sections are the law on the rest's length and
 * floor-to-dorsum height, each section's top on the law's dorsum
 * (`humanTongueOutline`) and each quarter's conic shoulder the law's. Its half
 * widths are the law's on one scale, the least-squares one that rests the
 * margins of the law's sections beside the lower arch the law's clearance
 * inside the arch's lingual faces (`IAutoMovieHumanTongueRest.margin`), as
 * MetaHuman's stand inside its arch. Each end closes to a point over the
 * length share before its nearest section. The root closes as a rounded end
 * (`HUMAN_MOUTH_ROUNDED_END`), where the sections hardly change. The tip
 * closes on the dorsum through its tip circle, and its half widths and depths
 * below the centre on quadrants that continue the last two sections' taper
 * (`humanMouthTaperedEnd`): there the sections still narrow and fall, and a
 * rounded end joined level raised a rim round the tip. The station is the
 * distance from the back along the length, which a material frame along the
 * tongue reads as a share of the length.
 *
 * @param tongue The tongue's rest.
 * @param step Largest station step of the loft, mm.
 * @returns The tongue's view part, named `mouth.tongue`.
 */
export function humanTongue(
  tongue: IAutoMovieHumanTongueRest,
  step: number,
): IAutoMovieViewPart {
  const law: IHumanMouthTongueLaw = HUMAN_MOUTH_PRIOR_TONGUE;
  const length: number = tongue.tip - tongue.back;
  const height: number = tongue.dorsum - tongue.floor;
  const margin: [number, number][] = tongue.margin;
  if (!(length > 0 && height > 0))
    throw new Error("tongue requires a positive length and height");
  if (
    margin.length < 2 ||
    margin.some(
      ([x, half]: [number, number], k: number): boolean =>
        !(half > 0) || (k > 0 && !(x > margin[k - 1]![0])),
    )
  )
    throw new Error(
      "tongue requires a margin of positive half widths by increasing place",
    );

  // The scale minimising the squared gaps between the law's half widths and
  // the margin less the clearance, linear between its points, at the sections
  // beside it.
  let along: number = 0;
  let square: number = 0;
  law.shares.forEach((share: number, i: number): void => {
    const x: number = tongue.back + share * length;
    if (x < margin[0]![0] || x > margin.at(-1)![0]) return;
    let k: number = 0;
    while (k + 2 < margin.length && margin[k + 1]![0] < x) ++k;
    const [x0, z0]: [number, number] = margin[k]!;
    const [x1, z1]: [number, number] = margin[k + 1]!;
    along +=
      law.width[i]! *
      (z0 + ((z1 - z0) * (x - x0)) / (x1 - x0) - law.clearance);
    square += law.width[i]! * law.width[i]!;
  });
  if (!(square > 0))
    throw new Error("tongue requires the lower arch beside its sections");
  const width: number = along / square;

  // Rows `(share, centre, up, down, half width, upper shoulder, lower
  // shoulder)`, lengths in millimetres.
  type Row = [number, number, number, number, number, number, number];
  const top: (along: number) => number = humanTongueOutline(
    law.outline,
    law.tip,
    length / height,
  );
  const held: Row[] = law.shares.map((share: number, i: number): Row => {
    const centre: number = tongue.floor + law.centre[i]! * height;
    return [
      share,
      centre,
      tongue.floor + top(share) * height - centre,
      centre - (tongue.floor + law.bottom[i]! * height),
      law.width[i]! * width,
      law.shoulderUp[i]!,
      law.shoulderDown[i]!,
    ];
  });
  const first: Row = held[0]!;
  const last: Row = held.at(-1)!;
  const before: Row = held.at(-2)!;
  const tip: number = tongue.floor + law.tip * height;
  const taper = (read: (row: Row) => number): ((share: number) => number) =>
    humanMouthTaperedEnd([before[0], read(before)], [last[0], read(last)], 1);
  const down: (share: number) => number = taper((row: Row): number => row[3]);
  const half: (share: number) => number = taper((row: Row): number => row[4]);
  const rows: Row[] = [
    [0, first[1], 0, 0, 0, first[5], first[6]],
    ...HUMAN_MOUTH_ROUNDED_END.map(([s, reach]): Row => [
      s * first[0],
      first[1],
      first[2] * reach,
      first[3] * reach,
      first[4] * reach,
      first[5],
      first[6],
    ]),
    ...held,
    ...[...HUMAN_MOUTH_ROUNDED_END].reverse().map(([s]): Row => {
      const share: number = 1 - s * (1 - last[0]);
      const centre: number = tip + s * (last[1] - tip);
      return [
        share,
        centre,
        tongue.floor + top(share) * height - centre,
        down(share),
        half(share),
        last[5],
        last[6],
      ];
    }),
    [1, tip, 0, 0, 0, last[5], last[6]],
  ];

  function outline(read: (row: Row) => number): IAutoMovieViewPart.IOutline {
    return {
      knots: rows.map(
        (row: Row, i: number): IAutoMovieViewPart.IKnot => ({
          site: `mouth.tongue.${i}`,
          station: row[0] * length,
          value: read(row),
        }),
      ),
    };
  }
  const axis: IAutoMovieResult<IAutoMovieViewAxis.IAxis> =
    AutoMovieEngineViewParallelAxis.create(
      {
        x: outline((row: Row): number => tongue.back + row[0] * length),
        y: outline((row: Row): number => row[1]),
        z: outline((): number => 0),
      },
      [0, 0, 1],
      [0, 1, 0],
    );
  if (!axis.success) throw new Error(`tongue axis: ${axis.reason}`);
  const count: number = Math.max(2, Math.ceil(length / step));
  const lift = (row: Row): number => (row[5] - row[6]) / 2;
  // The underside steps up where the free tip leaves the floor, and its
  // shoulder fills out with it, which a natural cubic rings past as a ledge
  // across the tip (`humanMouthOutline`): the measured rows hold their shape.
  function stepped(
    site: string,
    read: (row: Row) => number,
  ): IAutoMovieViewPart.IOutline {
    return humanMouthOutline(
      site,
      rows.map((row: Row): [number, number] => [row[0] * length, read(row)]),
      [
        1 + HUMAN_MOUTH_ROUNDED_END.length,
        HUMAN_MOUTH_ROUNDED_END.length + held.length,
      ],
    );
  }
  return {
    name: "mouth.tongue",
    axis: axis.value,
    stations: Array.from(
      { length: count + 1 },
      (_: unknown, i: number): number =>
        i === count ? length : (length * i) / count,
    ),
    front: {
      positive: outline((row: Row): number => row[4]),
      negative: outline((row: Row): number => -row[4]),
    },
    side: {
      positive: outline((row: Row): number => row[2]),
      negative: stepped("mouth.tongue.down", (row: Row): number => -row[3]),
    },
    fullness: {
      kind: "shoulder",
      shoulder: stepped(
        "mouth.tongue.shoulder",
        (row: Row): number => (row[5] + row[6]) / 2,
      ),
      departures: [
        stepped("mouth.tongue.lift", lift),
        stepped("mouth.tongue.lift", lift),
        stepped("mouth.tongue.drop", (row: Row): number => -lift(row)),
        stepped("mouth.tongue.drop", (row: Row): number => -lift(row)),
      ],
    },
    pole: "both",
    order: 24,
    samples: 96,
  };
}
