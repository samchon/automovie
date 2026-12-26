import type { IMovement } from "../leg-solving/IMovement";
import type { IRootSection } from "./IRootSection";

/**
 * Let the curves of a root count where a mass or the way to a target leads it.
 *
 * No statement gives such a root a place, so its sections say that it rests. It has places of its
 * own there all the same, like one that a base states. A section that is led for a part of its time
 * alone is divided there, and in the rest of it the root stands where it has been left. Of several that lead it at
 * one time the last one has written the curves, so its axes count.
 */
export function ledSections(
  sections: readonly IRootSection[],
  led: readonly IMovement.ILed[],
): readonly IRootSection[] {
  return sections.flatMap((found): readonly IRootSection[] => {
    if (found.by !== "rest") return [found];
    const { start, end } = found.interval;
    const own: readonly IMovement.ILed[] = led.filter(({ body }) => body === found.body);
    const borders: readonly number[] = [
      ...new Set([start, ...own.flatMap(({ interval }) => [interval.start, interval.end]).filter((
        second,
      ) => start < second && second < end)]),
    ].sort((a, b) => a - b);
    const divided: IRootSection[] = [];
    borders.forEach((from, index) => {
      const to: number = borders[index + 1] ?? end;
      const leader: IMovement.ILed | undefined = own.filter(({ interval }) => interval.start <= from && to <= interval.end).at(-1);
      const by: IRootSection["by"] = leader === undefined ? "rest" : "base";
      const last: IRootSection | undefined = divided.at(-1);
      if (last?.by === by && last.in === leader?.in)
        divided[divided.length - 1] = { ...last, interval: { start: last.interval.start, end: to } };
      else divided.push({ ...found, by, interval: { start: from, end: to }, ...(leader?.in === undefined ? {} : { in: leader.in }) });
    });
    return divided;
  });
}
