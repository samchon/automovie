import type { ApplyGoals } from "../human-action/ApplyGoals";

/** Let these performers wear one more turn over everything that already moves them. */
export function layOver(
  under: ReadonlyMap<string, ApplyGoals>,
  performers: Iterable<string>,
  apply: ApplyGoals,
): ReadonlyMap<string, ApplyGoals> {
  const laid: Map<string, ApplyGoals> = new Map(under);
  for (const id of performers) {
    const beneath: ApplyGoals | undefined = under.get(id);
    laid.set(id, (instant, actor) => {
      const posed = beneath?.(instant, actor);
      return posed && !posed.success
        ? posed
        : apply(instant, posed?.value ?? actor);
    });
  }
  return laid;
}
