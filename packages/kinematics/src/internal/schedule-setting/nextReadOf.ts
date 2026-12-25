import type { ITimed } from "../leg-solving/ITimed";

/** The next second behind another one at which a statement reads something of a body, at most `until`. */
export function nextReadOf(
  { staging, reads, schedule: { seconds } }: Pick<ITimed, "staging" | "reads" | "schedule">,
  body: number,
  second: number,
  until: number,
): number {
  const { root, coordinates } = reads.bodies[body]!;
  let next: number = until;
  for (
    const statement of
    new Set([root, ...coordinates].flatMap((all) => Array.from(all)))
  ) {
    const { from, to, moments } = staging.statements[statement]!;
    for (const moment of [from, to, ...moments]) {
      const at: number = moment < 0 ? Number.NaN : seconds[moment]!;
      if (second < at && at < next) next = at;
    }
  }
  return next;
}
