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

  // Gather delayed leaders once per statement; statements without delayed frames can never fire.
  const delayed: {
    readonly number: number;
    readonly interval: IAutoMovieMotionInterval;
    readonly leaders: readonly ILeader[];
  }[] = [];
  for (let number: number = 0; number < staging.statements.length; ++number) {
    const { frames } = staging.statements[number]!;
    const leaders: ILeader[] = [];
    for (let f: number = 0; f < frames.length; ++f)
      collectLeaders(frames[f]!, 0, leaders);
    if (leaders.length === 0) continue;
    delayed.push({
      number,
      interval: statementInterval(staging, seconds, number),
      leaders,
    });
  }
  if (delayed.length === 0) return;

  /** Ways that lead a root. They are laid before every step, and no solve moves them. */
  const laid: Set<number> = new Set();
  for (const { way: { frame, statement } } of ways)
    if (frame.type === "fixed" && frame.link === 0) laid.add(statement);

  // Index solved roots and solved coordinate links once across all non-laid statements.
  const bodyCount: number = staging.bodies.length;
  const solvedRoot: Uint8Array = new Uint8Array(bodyCount);
  const solvedAnyCoordinate: Uint8Array = new Uint8Array(bodyCount);
  const solvedLinks: (Set<number> | undefined)[] = Array.from(
    { length: bodyCount },
    (): undefined => undefined,
  );
  for (let number: number = 0; number < reads.statements.length; ++number) {
    if (laid.has(number)) continue;
    for (const one of reads.statements[number]!.may) {
      if (one.root) solvedRoot[one.body] = 1;
      if (one.coordinates.length > 0) {
        solvedAnyCoordinate[one.body] = 1;
        let links: Set<number> | undefined = solvedLinks[one.body];
        if (links === undefined) {
          links = new Set();
          solvedLinks[one.body] = links;
        }
        const { coordinates } = staging.bodies[one.body]!.rig;
        for (let i: number = 0; i < one.coordinates.length; ++i)
          links.add(coordinates[one.coordinates[i]!]!.link);
      }
    }
  }

  /** Whether a solve moves what leads. */
  const isSolved = ({ body, link }: ILeader): boolean => {
    if (solvedRoot[body] === 1) return true;
    if (link === null) return solvedAnyCoordinate[body] === 1;
    const links: Set<number> | undefined = solvedLinks[body];
    if (links === undefined) return false;
    const rigLinks = staging.bodies[body]!.rig.links;
    for (let one: number = link; one > 0; one = rigLinks[one]!.parent)
      if (links.has(one)) return true;
    return false;
  };

  for (const { stretches } of steps) {
    const isIn = (
      body: number,
      start: number,
      end: number,
    ): boolean => {
      for (let i: number = 0; i < stretches.length; ++i) {
        const one = stretches[i]!;
        if (
          one.body === body &&
          seconds[one.from]! <= end &&
          start <= seconds[one.to]!
        )
          return true;
      }
      return false;
    };
    for (let d: number = 0; d < delayed.length; ++d) {
      const { number, interval: { start, end }, leaders } = delayed[d]!;
      let changedInStep: boolean = false;
      for (const body of reads.statements[number]!.changes) {
        if (isIn(body, start, end)) {
          changedInStep = true;
          break;
        }
      }
      if (!changedInStep) continue;
      let leader: ILeader | undefined;
      for (let i: number = 0; i < leaders.length; ++i) {
        const one: ILeader = leaders[i]!;
        if (isIn(one.body, start - one.delay, end - one.delay) && isSolved(one)) {
          leader = one;
          break;
        }
      }
      if (leader === undefined) continue;
      const { address } = staging.statements[number]!;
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
function collectLeaders(
  frame: IAutoMovieResolvedFrame,
  delay: number,
  out: ILeader[],
): void {
  if (frame.type === "fixed") {
    if (frame.body !== -1 && delay !== 0)
      out.push({ body: frame.body, link: frame.link, delay });
    return;
  }
  if (frame.type === "loose") return;
  const { rule, of, bodies } = frame;
  if (delay === 0 && delaysOfFrame(frame).every((one) => one === 0)) return;
  if (rule.type === "held" || rule.type === "base") return;
  const later: number = delay + (rule.type === "delayed" ? rule.seconds : 0);
  if (later !== 0)
    for (const body of bodies) out.push({ body, link: null, delay: later });
  for (let i: number = 0; i < of.length; ++i) collectLeaders(of[i]!, later, out);
}
