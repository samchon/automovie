import {
  AutoMovieEngineViewOutline,
  AutoMovieEngineViewParallelAxis,
} from "@automovie/engine";
import type {
  IAutoMovieHumanTongueRest,
  IAutoMovieResult,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_TONGUE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import { HUMAN_MOUTH_ROUNDED_END } from "./HUMAN_MOUTH_ROUNDED_END";
import type { IHumanTongueSection } from "./IHumanTongueSection";
import { humanMouthOutline } from "./humanMouthOutline";
import { humanTongueSections } from "./humanTongueSections";

/**
 * The tongue at rest: one closed loft along its length from its root to its
 * tip.
 *
 * The midline follows Birkholz 2013, Figure 7, with an elliptical body
 * (`humanTongueOutline`, docs/sources/birkholz-2013-vocal-tract.md).
 * The lower dental arch sets the transverse scale (`humanTongueSections`).
 * The free underside follows the CC0 MakeHuman tongue01 proxy between
 * the floor and the incisor (docs/sources/makehuman-oral-proxies.md).
 *
 * The sections lie in parallel planes square to the length (+X), as the tongue
 * law (`HUMAN_MOUTH_PRIOR_TONGUE`) reads them, their chart `u` lateral (+Z)
 * and `v` up (+Y). Each plane's origin sits on the midline at the section's
 * widest level (`IHumanMouthTongueLaw.centre`), so the sides touch where it is
 * widest while the planes never tilt with that level: a tangent-square axis
 * through levels that rise and fall turns sharper than the sections are deep
 * and folds them. The sections are `humanTongueSections`': the law's on the
 * rest's length, height and arch, the root closed as a rounded end, where the
 * sections hardly change, and the tip on the dorsum through its tip circle,
 * its half widths and depths continuing the last two sections' taper: there
 * the sections still narrow and fall, and a rounded end joined level raised a
 * rim round the tip. The station is the distance from the back along the
 * length, which a material frame along the tongue reads as a share of the
 * length.
 *
 * @param tongue The tongue's rest.
 * @param step Largest station step of the loft, mm.
 * @returns The tongue's view part, named `mouth.tongue`.
 */
export function humanTongue(
  tongue: IAutoMovieHumanTongueRest,
  step: number,
): IAutoMovieViewPart {
  const length: number = tongue.tip - tongue.back;
  const rows: IHumanTongueSection[] = humanTongueSections(tongue);
  const held: number = HUMAN_MOUTH_PRIOR_TONGUE.shares.length;
  const stations: number[] = rows.map(
    (row: IHumanTongueSection): number => row.share * length,
  );
  const run: [number, number] = [
    1 + HUMAN_MOUTH_ROUNDED_END.length,
    HUMAN_MOUTH_ROUNDED_END.length + held,
  ];

  function outline(
    read: (row: IHumanTongueSection, station: number) => number,
  ): IAutoMovieViewPart.IOutline {
    return {
      knots: rows.map(
        (row: IHumanTongueSection, i: number): IAutoMovieViewPart.IKnot => ({
          site: `mouth.tongue.${i}`,
          station: stations[i]!,
          value: read(row, stations[i]!),
        }),
      ),
    };
  }
  const axis: IAutoMovieResult<IAutoMovieViewAxis.IAxis> =
    AutoMovieEngineViewParallelAxis.create(
      {
        x: outline((_: IHumanTongueSection, station: number): number =>
          tongue.back + station,
        ),
        y: outline((row: IHumanTongueSection): number => row.centre),
        z: outline((): number => 0),
      },
      [0, 0, 1],
      [0, 1, 0],
    );
  if (!axis.success) throw new Error(`tongue axis: ${axis.reason}`);
  const count: number = Math.max(2, Math.ceil(length / step));
  // Preserve the measured changes of slope along the free underside
  // and where its shoulder fills out towards the tip.
  function stepped(
    site: string,
    read: (row: IHumanTongueSection) => number,
  ): IAutoMovieViewPart.IOutline {
    return humanMouthOutline(
      site,
      rows.map((row: IHumanTongueSection, i: number): [number, number] => [
        stations[i]!,
        read(row),
      ]),
      run,
    );
  }
  const lift: IAutoMovieViewPart.IOutline = stepped(
    "mouth.tongue.lift",
    (row: IHumanTongueSection): number => (row.shoulderUp - row.shoulderDown) / 2,
  );
  const drop: IAutoMovieViewPart.IOutline = AutoMovieEngineViewOutline.scale(lift, 1, -1);
  return {
    name: "mouth.tongue",
    axis: axis.value,
    stations: Array.from(
      { length: count + 1 },
      (_: unknown, i: number): number =>
        i === count ? length : (length * i) / count,
    ),
    front: {
      positive: outline((row: IHumanTongueSection): number => row.half),
      negative: outline((row: IHumanTongueSection): number => -row.half),
    },
    side: {
      positive: outline((row: IHumanTongueSection): number => row.up),
      negative: stepped(
        "mouth.tongue.down",
        (row: IHumanTongueSection): number => -row.down,
      ),
    },
    fullness: {
      kind: "shoulder",
      shoulder: stepped(
        "mouth.tongue.shoulder",
        (row: IHumanTongueSection): number =>
          (row.shoulderUp + row.shoulderDown) / 2,
      ),
      departures: [lift, lift, drop, drop],
    },
    pole: "both",
    order: 24,
    samples: 96,
  };
}
