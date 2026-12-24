import type {
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsBaseChecking } from "@automovie/kinematics";

import type { ICorrected } from "./ICorrected";
import type { IMovedFrame } from "./IMovedFrame";
import type { IMovement } from "./IMovement";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import type { ITimed } from "./ITimed";
import { SPAN_GROWTHS } from "./SPAN_GROWTHS";
import { checkMovement } from "./checkMovement";
import { collectHeld } from "./collectHeld";
import { correctSpans } from "./correctSpans";
import { findingsOf } from "./findingsOf";
import { holdFindings } from "./holdFindings";
import { isRateLimit } from "./isRateLimit";
import { overlapInTime } from "./overlapInTime";
import { placeFinding } from "./placeFinding";
import { playMovement } from "./playMovement";
import { stagingFinding } from "./stagingFinding";
import { tellAt } from "./tellAt";
import { wantedFrames } from "./wantedFrames";
import { worsenedMisses } from "./worsenedMisses";

/**
 * Lead the frames of a step to where additions want them, over a movement that has settled.
 *
 * An addition ranks behind every wish and behind the way of the mass. So everything else is settled
 * without it, and the same corrections run once more with it as the one new condition. What they
 * find is a layer of its own, and neither the mass nor a round of the step ever reads it. So once
 * behind the rounds gives what once in each of them would.
 *
 * Where a wish or a limit of the rig is missed by more than before, nothing of the additions is laid
 * in that time, and that is told at them. More time answers no addition, so a limit of speed that is
 * passed is left to the report.
 *
 * It ends, because each look behind the corrections takes at least one of their spans away.
 *
 * @param step Number of the step. An addition belongs to the one that works on a body which may move
 *   for it. In a later one its frame is asked for again from the movement as it is then.
 */
export function raiseFrames(
  declared: ITimed,
  settled: Pick<ICorrected, "movement" | "look">,
  step: number,
): IRaised {
  const { staging, reads, steps, passes } = declared;
  const { movement, look: before } = settled;
  const nothing: IRaised = { movement, look: before, held: [], rounds: [] };
  const own: ReadonlySet<number> = new Set(
    steps[step]!.stretches.map(({ body }) => body),
  );
  const asked: IMovement["added"]["frames"] = movement.added.frames.filter(
    ({ addition }) =>
      reads.statements[addition]!.may.some(({ body }) => own.has(body)),
  );
  if (asked.length === 0) return nothing;
  const tell = (failed: IAutoMovieStagingResult<unknown, unknown>): void =>
    findingsOf(failed).forEach(
      tellAt(passes, ["bodies", steps[step]!.stretches[0]!.body]),
    );

  // What an earlier step has raised is no part of the place from which an addition counts.
  const below: IAutoMovieStagingResult<IMovement> =
    movement.raised.length === 0
      ? { success: true, value: movement }
      : playMovement(declared, { ...movement, raised: [] });
  if (!below.success) {
    tell(below);
    return nothing;
  }
  const frames: readonly IMovedFrame[] = wantedFrames(declared, {
    pieces: below.value.pieces,
    added: { ...movement.added, frames: asked },
  });
  if (frames.length === 0) return nothing;
  const start: IMovement = {
    ...movement,
    moved: [
      ...movement.moved.filter((one) => !frames.some((other) => sharesTarget(one, other))),
      ...frames,
    ],
  };

  const { timed, release } = holdFindings(declared);
  const raised: IAutoMovieStagingResult<ICorrected> = correctSpans(
    timed,
    start,
    step,
    [],
    { growths: SPAN_GROWTHS, known: [], settled: before },
  );
  if (!raised.success) {
    tell(raised);
    return { ...nothing, movement: start };
  }
  let { movement: played, look, works } = raised.value;
  const dropped: ISpanWork[] = [];
  while (works.length > 0) {
    const broken: readonly AutoMovieKinematicsBaseChecking.IMiss[] = worsenedMisses(before.checked.answers, look.checked.answers).filter(
      isStronger,
    );
    if (broken.length === 0) break;
    const near: readonly ISpanWork[] = works.filter(({ span }) =>
      broken.some(
        ({ interval, bodies }) => overlapInTime(interval, span.interval) && span.unknowns.some((
          { body },
        ) => bodies.includes(body)),
      ),
    );
    const gone: readonly ISpanWork[] = near.length > 0 ? near : works;
    works = works.filter((work) => !gone.includes(work));
    dropped.push(...gone);
    const next: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...start,
      ...(played.made === undefined ? {} : { made: played.made }),
      raised: [
        ...start.raised,
        ...works.flatMap(({ corrections }) => corrections),
      ],
    });
    const looked: ReturnType<typeof checkMovement> = next.success
      ? checkMovement(timed, next.value, step, look, next.value.moved)
      : next;
    if (!next.success || !looked.success) {
      tell(looked);
      tellDropped([...dropped, ...works]);
      return { ...nothing, movement: start };
    }
    played = next.value;
    look = looked.value;
  }
  if (works.length > 0) release();
  tellDropped(dropped);
  return {
    movement: played,
    look,
    held: collectHeld(works.flatMap(({ knots }) => knots.map(onlyAdditions))),
    rounds: raised.value.rounds,
  };

  /** Whether something is missed that comes before an addition and that a smaller one would keep. */
  function isStronger(miss: AutoMovieKinematicsBaseChecking.IMiss): boolean {
    return miss.statement >= 0
      ? staging.statements[miss.statement]!.statement.type !== "addition"
      : !isRateLimit(miss);
  }

  /** What the wishes answered there was said by the solves of the settled movement. */
  function onlyAdditions(knot: ISolvedKnot): ISolvedKnot {
    return {
      ...knot,
      parts: knot.parts.map((part) => ({
        ...part,
        answers: part.answers.filter(
          ({ statement }) => statement >= 0 && staging.statements[statement]!.statement.type === "addition",
        ),
      })),
    };
  }

  function tellDropped(spans: readonly ISpanWork[]): void {
    for (const { span } of spans)
      for (
        const { statement, target, interval } of
        frames.flatMap((
        { targets },
      ) => targets)
      ) {
        if (
          !span.statements.includes(statement) ||
          !overlapInTime(interval, span.interval)
        )
          continue;
        const { start: from, end: to } = {
          start: Math.max(interval.start, span.interval.start),
          end: Math.min(interval.end, span.interval.end),
        };
        passes.tell(
          placeFinding(staging, statement, stagingFinding({
            kind: "conflict",
            severity: "warning",
            segments: ["on", target],
            value: null,
            expected: "An addition that leaves room for every wish and every limit",
            reason: `From ${Number(from.toPrecision(6))} s to ${Number(to.toPrecision(6))} s the bodies cannot follow this addition without missing what comes before it. Nothing of it is played there.`,
            fix: "Make the addition smaller, or let more joints move for its frame.",
          })),
        );
      }
  }
}

/** The movement of a step with its frames where additions want them. */
interface IRaised extends Pick<ICorrected, "movement" | "look"> {
  /** What stood against the additions. */
  readonly held: readonly IAutoMovieStagingHeld[];

  /** Work that stopped at its number of rounds. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];
}

function sharesTarget(a: IMovedFrame, b: IMovedFrame): boolean {
  return a.targets.some((one) =>
    b.targets.some(
      (other) => other.statement === one.statement && other.target === one.target,
    ),
  );
}
