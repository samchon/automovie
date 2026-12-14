import type { IAutoMovieHumanTongueRest } from "@automovie/interface";

import { smoothstep5 } from "../../skin-rig/smoothstep5";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import type { IHumanMouthTongueLaw } from "../mouth-prior/IHumanMouthTongueLaw";
import { HUMAN_MOUTH_ROUNDED_END } from "./HUMAN_MOUTH_ROUNDED_END";
import type { IHumanTongueSection } from "./IHumanTongueSection";
import { humanMouthTaperedEnd } from "./humanMouthTaperedEnd";
import { humanTongueOutline } from "./humanTongueOutline";

/**
 * The resting tongue's sections from its root to its tip, the ones its loft
 * (`humanTongue`) passes through and its helpers (`deriveHumanTongueRig`) sit
 * in.
 *
 * The law's sections (`HUMAN_MOUTH_PRIOR_TONGUE`) on the rest's length and
 * floor-to-dorsum height, each top on the law's dorsum (`humanTongueOutline`)
 * and each half width the law's on one scale: the least-squares one that rests
 * the margins of the law's sections beside the lower arch the law's clearance
 * inside the arch's lingual faces (`IAutoMovieHumanTongueRest.margin`). Each
 * end closes to a point over the length share before its nearest section: the
 * root as a rounded end (`HUMAN_MOUTH_ROUNDED_END`), the tip on the dorsum,
 * with half widths and depths below the centre that continue the last two
 * sections' taper (`humanMouthTaperedEnd`).
 *
 * Fit the free blade to the tip placed by the lower incisors. The shift
 * starts at the first molar and ends at the tip, with zero first and second
 * derivatives there (docs/sources/birkholz-2013-vocal-tract.md).
 * Register the free underside of the closed MakeHuman tongue proxy to
 * the recipient's floor and resting tip. Lifting the blade preserves its
 * depth. Lowering it compresses the available space above the floor
 * (docs/sources/makehuman-oral-proxies.md).
 *
 * @param tongue The tongue's rest.
 * @param law The tongue's sections as shares.
 * @returns The sections by increasing share: the root's point, its rounded
 *   end, the law's sections, the tip's closing and the tip's point.
 */
export function humanTongueSections(
  tongue: IAutoMovieHumanTongueRest,
  law: IHumanMouthTongueLaw = HUMAN_MOUTH_PRIOR_TONGUE,
): IHumanTongueSection[] {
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

  // Linear interpolation of the lingual support margin at station `x`, or
  // `Infinity` outside its span.
  function marginAt(x: number): number {
    if (x < margin[0]![0] || x > margin.at(-1)![0]) return Infinity;
    let k: number = 0;
    while (k + 2 < margin.length && margin[k + 1]![0] < x) ++k;
    const [x0, z0]: [number, number] = margin[k]!;
    const [x1, z1]: [number, number] = margin[k + 1]!;
    return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
  }
  // The scale minimising the squared gaps between the law's half widths and
  // the margin less the clearance, linear between its points, at the sections
  // beside it.
  let along: number = 0;
  let square: number = 0;
  const stations: number[] = law.shares.map(
    (share: number): number => tongue.back + share * length,
  );
  stations.forEach((x: number, i: number): void => {
    const bound: number = marginAt(x);
    if (!Number.isFinite(bound)) return;
    along += law.width[i]! * (bound - law.clearance);
    square += law.width[i]! * law.width[i]!;
  });
  if (!(square > 0))
    throw new Error("tongue requires the lower arch beside its sections");
  const width: number = along / square;

  const top: (along: number) => number = humanTongueOutline(
    law.outline,
    law.tip,
    length / height,
  );
  const blade: number = tongue.tip - tongue.molars;
  const tipHeight: number = tongue.tipTop - tongue.floor;
  if (!(blade > 0 && tipHeight >= 0))
    throw new Error("tongue requires a tip ahead of the molars and on or above the floor");
  const neutral: number = law.tip * height;
  const rise: number = tipHeight - neutral;
  const raised: boolean = rise > 0;
  const registered: number = raised ? neutral : tipHeight;
  function lift(x: number): number {
    return rise * smoothstep5((x - tongue.molars) / blade);
  }
  const centres: number[] = law.centre.map(
    (level: number): number => level * height,
  );
  // Enforce a non-increasing anterior width scale across arch-bounded sections
  // so clamping behind the premolars cannot leave the anterior blade wider in
  // law-ratio than the section behind it (preventing scalloped lateral shoulders).
  let activeScale: number = width;
  const held: IHumanTongueSection[] = law.shares.map(
    (share: number, i: number): IHumanTongueSection => {
      const level: number = centres[i]!;
      const adjusted: number = level + lift(stations[i]!);
      const bound: number = marginAt(stations[i]!);
      if (Number.isFinite(bound) && law.width[i]! > 0) {
        activeScale = Math.min(activeScale, (bound - law.clearance) / law.width[i]!);
      }
      return {
        share,
        centre: tongue.floor + adjusted,
        up: top(share) * height - level,
        down: (raised ? level : adjusted) - law.bottom[i]! * registered,
        half: Math.min(law.width[i]! * activeScale, bound - law.clearance),
        shoulderUp: law.shoulderUp[i]!,
        shoulderDown: law.shoulderDown[i]!,
      };
    },
  );
  const first: IHumanTongueSection = held[0]!;
  const last: IHumanTongueSection = held.at(-1)!;
  const before: IHumanTongueSection = held.at(-2)!;
  // Keep the last held interval within `humanMouthTaperedEnd`'s elliptic
  // closure slope bound (`q <= 0.44 < STEEPEST = 0.45`) so clamping `last`
  // against an anterior crown cannot force the tip's taper to slow before `1`.
  const maxBeforeHalf: number =
    last.half * (1 + (0.44 * (last.share - before.share)) / (1 - last.share));
  if (before.half > maxBeforeHalf) before.half = maxBeforeHalf;
  const tip: number = tongue.tipTop;
  const depth: number = 1 - last.share;
  const offset: number = centres.at(-1)! - neutral;
  function taper(
    read: (section: IHumanTongueSection) => number,
  ): (share: number) => number {
    return humanMouthTaperedEnd(
      [before.share, read(before)],
      [last.share, read(last)],
      1,
    );
  }
  // Taper a fraction of the space above the floor. Even when the tip
  // meets the floor, an elliptic closure cannot dip underneath it.
  const down: (share: number) => number = taper(
    (section: IHumanTongueSection): number => section.down / (section.centre - tongue.floor),
  );
  const half: (share: number) => number = taper(
    (section: IHumanTongueSection): number => section.half,
  );
  function point(share: number, centre: number): IHumanTongueSection {
    const end: IHumanTongueSection = share === 0 ? first : last;
    return {
      share,
      centre,
      up: 0,
      down: 0,
      half: 0,
      shoulderUp: end.shoulderUp,
      shoulderDown: end.shoulderDown,
    };
  }
  return [
    point(0, first.centre),
    ...HUMAN_MOUTH_ROUNDED_END.map(
      ([s, reach]: readonly [number, number]): IHumanTongueSection => ({
        ...first,
        share: s * first.share,
        up: first.up * reach,
        down: first.down * reach,
        half: first.half * reach,
      }),
    ),
    ...held,
    ...[...HUMAN_MOUTH_ROUNDED_END].reverse().map(
      ([s]: readonly [number, number]): IHumanTongueSection => {
        const share: number = 1 - s * depth;
        const level: number = neutral + s * offset;
        const adjusted: number = level + lift(tongue.back + share * length);
        return {
          share,
          centre: tongue.floor + adjusted,
          up: top(share) * height - level,
          down: down(share) * adjusted,
          half: half(share),
          shoulderUp: last.shoulderUp,
          shoulderDown: last.shoulderDown,
        };
      },
    ),
    point(1, tip),
  ];
}
