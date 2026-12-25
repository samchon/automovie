import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import { delaysOfFrame } from "../frame-owners/delaysOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { locateStatement } from "./locateStatement";
import { stagingFinding } from "./stagingFinding";

/**
 * Tell where something follows a body with a delay that is solved together with
 * it.
 *
 * Whoever leads is finished first, so what was some seconds ago is known. Where
 * both wait for each other they are one step, and the follower reads the leader
 * as it was laid before that step. Each step tells it once.
 */
export function tellDelayRings(
  timed: Pick<
    ITimed,
    "passes" | "staging" | "reads" | "schedule" | "steps" | "ways"
  >,
): void {
  const { passes, staging, reads, steps, ways } = timed;
  const { seconds } = timed.schedule;
  /** Ways that lead a root. They are laid before every step, and no solve moves them. */
  const laid: ReadonlySet<number> = new Set(
    ways.flatMap(({ way: { frame, statement } }) =>
      frame.type === "fixed" && frame.link === 0 ? [statement] : [],
    ),
  );
  /** Whether a solve moves what leads. */
  const isSolved = ({ body, link }: ILeader): boolean => {
    const { links, coordinates } = staging.bodies[body]!.rig;
    const chain: Set<number> = new Set();
    for (let one: number = link ?? 0; one > 0; one = links[one]!.parent)
      chain.add(one);
    return reads.statements.some(
      ({ may }, number) =>
        !laid.has(number) &&
        may.some(
          (one) =>
            one.body === body &&
            (one.root ||
              Array.from(one.coordinates).some(
                (coordinate) =>
                  link === null || chain.has(coordinates[coordinate]!.link),
              )),
        ),
    );
  };

  for (const { stretches } of steps) {
    const isIn = (
      body: number,
      { start, end }: IAutoMovieMotionInterval,
    ): boolean =>
      stretches.some(
        (one) =>
          one.body === body &&
          seconds[one.from]! <= end &&
          start <= seconds[one.to]!,
      );
    for (const [number, { address, frames }] of staging.statements.entries()) {
      const { start, end } = statementInterval(staging, seconds, number);
      if (
        !Array.from(reads.statements[number]!.changes).some((body) =>
          isIn(body, { start, end }),
        )
      )
        continue;
      const leader: ILeader | undefined = frames
        .flatMap((frame) => leadersOf(frame, 0))
        .find(
          (one) =>
            isIn(one.body, { start: start - one.delay, end: end - one.delay }) &&
            isSolved(one),
        );
      if (leader === undefined) continue;
      const { id } = staging.bodies[leader.body]!;
      passes.tell(
        stagingFinding({
          kind: "uncalculated",
          severity: "warning",
          segments: locateStatement(staging.staging.statements, address),
          value: id,
          expected: "Someone who leads and does not wait for who follows",
          reason: `It follows ${id} with a delay, and both are solved together because each waits for the other. It reads ${id} as that was before they were solved.`,
          fix: `Let ${id} go without waiting for what follows it.`,
        }),
      );
      break;
    }
  }
}

/** A body that a frame with a delay is read from. */
interface ILeader {
  readonly body: number;

  /** Number of the link, or `null` for the whole body. */
  readonly link: number | null;

  /** Seconds between the reading and what is read. */
  readonly delay: number;
}

/** @param delay Seconds that lie between the reading and this frame already. */
function leadersOf(
  frame: IAutoMovieResolvedFrame,
  delay: number,
): readonly ILeader[] {
  if (frame.type === "fixed")
    return frame.body === -1 || delay === 0
      ? []
      : [{ body: frame.body, link: frame.link, delay }];
  if (frame.type === "loose") return [];
  const { rule, of, bodies } = frame;
  if (delaysOfFrame(frame).every((one) => one === 0) && delay === 0) return [];
  if (rule.type === "held" || rule.type === "base") return [];
  const later: number = delay + (rule.type === "delayed" ? rule.seconds : 0);
  return [
    ...(later === 0
      ? []
      : Array.from(bodies, (body) => ({ body, link: null, delay: later }))),
    ...of.flatMap((one) => leadersOf(one, later)),
  ];
}
