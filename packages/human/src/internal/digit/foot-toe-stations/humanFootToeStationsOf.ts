import type { IAutoMovieHumanFootToeSpan } from "@automovie/interface";

/**
 * The section lengths of a toe, increasing, from its first section to its cap.
 *
 * @param toe The toe's span.
 * @param sections The toe's section count, at least 5.
 */
export function humanFootToeStationsOf(
  toe: Pick<IAutoMovieHumanFootToeSpan.IToe, "first" | "cap">,
  sections: number,
): number[] {
  const { first, cap }: Pick<IAutoMovieHumanFootToeSpan.IToe, "first" | "cap"> = toe;
  const length: number = cap - first;
  if (!Number.isSafeInteger(sections) || sections < 5)
    throw new Error("Toe sampling requires an integer count of at least five");
  if (!Number.isFinite(length) || length <= 0)
    throw new Error("Toe sampling requires a positive finite interval");

  // Preserve the three terminal intervals. Let the axial pitch decrease
  // linearly from the shaft pitch to zero over those intervals. Integrating
  // it gives a quadratic, whose full extent is 3/2 shaft pitches. Equal
  // increments of sqrt(distance to cap) resolve a rounded pole.
  const shaft: number = sections - 4;
  const pitch: number = length / (shaft + 1.5);
  const stations: number[] = [first];
  for (let i: number = 1; i < sections; ++i) {
    const left: number = sections - 1 - i;
    const s: number = i <= shaft
      ? first + pitch * i
      : cap - pitch * ((left * left) / 6);
    if (!(s > stations[i - 1]! && s <= cap))
      throw new Error("Toe stations cannot be distinguished at this precision");
    stations.push(s);
  }
  return stations;
}
