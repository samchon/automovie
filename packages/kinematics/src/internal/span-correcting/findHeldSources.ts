import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IHeldSource } from "./IHeldSource";

/**
 * Find the seconds that a hold ties to another one, each with its neighbour on the way there.
 *
 * A hold states that two frames stay together. It does not state where two bodies that both may move do
 * so. So a second of such a hold that has no pose of its own begins where its neighbour in that hold was
 * solved. From the movement below, each second would find a common place by itself, and two of one hold
 * could lie apart.
 *
 * A place that stands still, or that was read at one moment, is given. What reaches it is carried on by the
 * movement below meanwhile, so the difference of another second belongs to another pose of the limb and is
 * no start here.
 *
 * The seconds go on from the nearest one with a target before them, else from the one behind them. In a
 * hold without any target they go on from its first second.
 *
 * @param targets The seconds that have a pose of their own.
 * @returns The sources by second, in an order in which each source comes before what reads it.
 */
export function findHeldSources(
  { staging, reads, schedule }: Pick<ITimed, "staging" | "reads" | "schedule">,
  { seconds, statements, unknowns }: Pick<IAutoMovieResolvedSpan, "seconds" | "statements" | "unknowns">,
  targets: ReadonlySet<number>,
): ReadonlyMap<number, IHeldSource> {
  const sources: Map<number, IHeldSource> = new Map();
  const open: ReadonlyMap<number, IAutoMovieResolvedPart.IUnknown> = new Map(
    unknowns.filter(({ root, coordinates }) => root || coordinates.length > 0).map(
      (one) => [one.body, one],
    ),
  );
  const holds = Array.from(statements).flatMap((number) => {
    const { statement, frames } = staging.statements[number]!;
    return statement.type === "relation" && frames.slice(0, 2).every((frame) => open.has(rigidFrame(frame)?.body ?? -1))
      ? [{ number, ...statementInterval(staging, schedule.seconds, number) }]
      : [];
  });
  const openOf = (number: number): readonly IAutoMovieResolvedPart.IUnknown[] =>
    reads.statements[number]!.unknowns.flatMap(
      ({ body, root, coordinates }) => {
        const own: IAutoMovieResolvedPart.IUnknown | undefined = open.get(body);
        return own === undefined
          ? []
          : [
              {
                body,
                root: root && own.root,
                coordinates: coordinates.filter((one) =>
                  own.coordinates.includes(one),
                ),
              },
            ];
      },
    );
  const tie = (second: number, from: number): void => {
    if (targets.has(second) || sources.has(second)) return;
    const between = holds.filter(
      ({ start, end }) => start <= Math.min(second, from) && Math.max(second, from) <= end,
    );
    if (between.length > 0)
      sources.set(second, { from, unknowns: between.flatMap(({ number }) => openOf(number)) });
  };
  const rising: readonly number[] = [...seconds].sort((a, b) => a - b);
  const leads = (second: number): boolean => targets.has(second) ||
    sources.has(second);
  for (let i: number = 1; i < rising.length; ++i)
    if (leads(rising[i - 1]!)) tie(rising[i]!, rising[i - 1]!);
  for (let i: number = rising.length -
    2; i >= 0; --i)
    if (
    leads(rising[i + 1]!)
  )
    tie(rising[i]!, rising[i + 1]!);
  for (let i: number = 1; i < rising.length; ++i)
    tie(rising[i]!, rising[i - 1]!);
  return sources;
}
