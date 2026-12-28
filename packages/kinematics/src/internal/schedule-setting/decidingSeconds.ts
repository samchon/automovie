import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
} from "@automovie/interface";

import { listKeys } from "../joint-keeping/listKeys";
import type { ITimed } from "../leg-solving/ITimed";
import { sharesUnknown } from "../span-correcting/sharesUnknown";
import { statementInterval } from "./statementInterval";

/**
 * List the seconds at which a relation, a goal, a path or a key begins or ceases to decide some
 * unknowns, rising and each once.
 */
export function decidingSeconds(
  { staging, reads, schedule: { seconds } }: Pick<ITimed, "staging" | "reads" | "schedule">,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
): readonly number[] {
  const candidates: Set<number> = new Set();
  for (const { body, root, coordinates } of unknowns) {
    const row = reads.bodies[body];
    if (row === undefined) continue;
    if (root)
      for (const number of row.root) candidates.add(number);
    for (const coordinate of coordinates) {
      const list = row.coordinates[coordinate];
      if (list !== undefined)
        for (const number of list) candidates.add(number);
    }
  }
  const found: Set<number> = new Set();
  const add = (second: number): void => {
    if (second < Infinity) found.add(second);
  };
  for (const number of candidates) {
    const resolved = staging.statements[number]!;
    const { type } = resolved.statement;
    if (
      type !== "relation" && type !== "goal" && type !== "path" && type !== "keys"
    )
      continue;
    if (!sharesUnknown(reads.statements[number]!.may, unknowns)) continue;
    if (type === "keys") {
      for (const { moment } of listKeys(resolved)) add(seconds[moment]!);
      continue;
    }
    const { start, end }: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    add(start);
    add(end);
  }
  return [...found].sort((a, b) => a - b);
}
