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
  const found: readonly number[] = staging.statements.flatMap(
    (resolved, number): readonly number[] => {
      const { type } = resolved.statement;
      if (
        type !== "relation" && type !== "goal" && type !== "path" && type !== "keys"
      )
        return [];
      if (!sharesUnknown(reads.statements[number]!.may, unknowns)) return [];
      if (type === "keys")
        return listKeys(resolved).map(({ moment }) => seconds[moment]!);
      const { start, end }: IAutoMovieMotionInterval = statementInterval(
        staging,
        seconds,
        number,
      );
      return [start, end];
    },
  );
  return [...new Set(found.filter((second) => !Number.isNaN(second)))].sort(
    (a, b) => a - b,
  );
}
