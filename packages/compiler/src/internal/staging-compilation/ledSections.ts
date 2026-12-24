import type { IMovement } from "./IMovement";
import type { IRootSection } from "./IRootSection";

/**
 * Let the curves of a root count where a mass or the way to a target leads it.
 *
 * No statement gives such a root a place, so its sections say that it rests. It has places of its
 * own there all the same, like one that a base states.
 */
export function ledSections(sections: readonly IRootSection[], led: readonly IMovement.ILed[]): readonly IRootSection[] {
  return sections.map((found): IRootSection => {
    const isLed: boolean = led.some(
      ({ body, interval: { start, end } }) => body === found.body && start <= found.interval.start && found.interval.end <= end,
    );
    return found.by === "rest" && isLed ? { ...found, by: "base" } : found;
  });
}
