import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { approachOf } from "../target-solving/approachOf";
import type { IFreeContact } from "./IFreeContact";
import { listFree } from "./listFree";

/**
 * Tell between which moments a contact at a free second can lie.
 *
 * Who goes there leaves where the statement says so, or else at the last moment before the
 * contact at which something that moves the same bodies begins or ends. An addition is none of
 * these, because it lies over the way and leads nobody. The last arrival is a second and may lie
 * between two moments, so the first stated one behind it is taken. The target is then known a little
 * further than needed and never too short.
 *
 * @param statement Number of the goal or the relation, whose first moment is the contact.
 */
export function openContact(
  { staging, reads, schedule: { seconds } }: Pick<ITimed, "staging" | "reads" | "schedule">,
  statement: number,
): IFreeContact {
  const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
  const { from: moment } = resolved;
  const met: number = seconds[moment]!;
  const free: ReadonlySet<number> = listFree(staging);
  const movers: ReadonlySet<number> = new Set(
    reads.statements[statement]!.may.map(({ body }) => body),
  );

  const left: readonly number[] = [
    ...Array.from(movers, (body) => staging.bodies[body]!.from),
    ...staging.statements.flatMap(({ statement: { type }, from, to }, number) =>
      from !== -1 && type !== "addition" && reads.statements[number]!.may.some((
        { body },
      ) => movers.has(body)) ? [from, to] : [],
    ),
  ].filter((one) => one !== moment && seconds[one]! < met);
  const from: number =
    approachOf(resolved)?.from ??
      left.reduce((last, one) => (seconds[one]! > seconds[last]! ? one : last), 0);

  const latest: number = Math.min(
    ...staging.durations.filter((one) => one.to === moment && one.most !== Infinity).map((
      one,
    ) => seconds[one.from]! + one.most),
  );
  const behind: readonly number[] = Array.from(seconds.keys()).filter(
    (one) => !free.has(one) && seconds[one]! >= latest,
  );
  const to: number = behind.reduce(
    (first, one) => (seconds[one]! < seconds[first]! ? one : first),
    1,
  );
  return { statement, open: { moment, from, to } };
}
