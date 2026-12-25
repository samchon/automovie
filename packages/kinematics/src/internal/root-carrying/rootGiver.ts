import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "./IRootSection";

/**
 * Tell what gives a root its place just before a second, or at the first one of its body. `null`
 * stands for a body that is not there.
 */
export function rootGiver(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  sections: readonly IRootSection[],
  body: number,
  second: number,
): IRootSection["by"] | null {
  const begin: number = seconds[staging.bodies[body]!.from]!;
  return (
    sections.find(
      ({ body: other, interval: { start, end } }) => other === body && (start < second || (start === begin && start === second)) && second <= end,
    )?.by ?? null
  );
}
