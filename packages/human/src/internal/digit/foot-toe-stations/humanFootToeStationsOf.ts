import type { IAutoMovieHumanFootToeSpan } from "@automovie/interface";

/**
 * The section lengths of a toe, increasing, from its first section to its cap.
 *
 * @param toe The toe's span.
 * @param sections The toe's section count, at least 5.
 */
export function humanFootToeStationsOf(
  toe: IAutoMovieHumanFootToeSpan.IToe,
  sections: number,
): number[] {
  const shaft: number = Math.max(1, sections - TIP_SECTIONS.length - 1);
  const shaftEnd: number = Math.max(toe.first + 0.5, toe.cap - TIP);
  const stations: number[] = [
    ...Array.from(
      { length: shaft + 1 },
      (_: unknown, i: number): number =>
        toe.first + ((shaftEnd - toe.first) * i) / shaft,
    ),
    ...TIP_SECTIONS.map((d: number): number => toe.cap - d),
  ];

  // A section closer than 0.1 mm to the one before adds nothing.
  return stations.filter(
    (s: number, i: number): boolean =>
      i === 0 || s > stations[i - 1]! + MIN_GAP,
  );
}

/**
 * Length short of the cap where the shaft's sections end, mm.
 */
const TIP: number = 2.5;

/**
 * The tip's sections, mm short of the cap where it closes.
 */
const TIP_SECTIONS: readonly number[] = [1.2, 0.3, 0];

/**
 * Least spacing between kept sections, mm.
 */
const MIN_GAP: number = 0.1;
