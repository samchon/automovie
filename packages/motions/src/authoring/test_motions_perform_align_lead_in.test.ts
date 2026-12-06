import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  HUMAN_SCHEDULE_CUT_TOLERANCE,
} from "../internal/performance-schedule/HUMAN_SCHEDULE_CUT_TOLERANCE";
import { standingPerformanceState } from "../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * An action synced by its own instant enters through its performer's lead-in at
 * the start the alignment settles on, and the lead-in's cut table is read
 * there, not at the unaligned target.
 *
 * A 2.3 s `tread` lead-in may be cut into `block` over [0, raise], its `raise`
 * event at share 0.25 (0.575 s). `block` reaches its `arrive` 1.25 s after it
 * starts and holds 0.25 s more. The composition treads, then syncs `block`'s
 * `arrive` to a bell's beat.
 *
 * Scenarios:
 *
 * 1. With the beat at 1.6 s, `block` starts at 0.35 s, share 0.152 of the tread
 *    and inside its window, though the beat itself lies at share 0.696, past
 *    `raise`: `arrive` falls on 1.6 s and the tread plays until 0.35 s.
 * 2. Trial timing reads the beat and then the settled start. The placed
 *    context and the final preparation use the settled start.
 * 3. With the beat at 2 s, `block` would start at 0.75 s, share 0.326, past
 *    `raise`: the cut is refused at that share, its window listed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the aligned and refused cuts and the timing trial.
 * @evidence contracts/development/testing.md#behavioral-verification Plays a two-action chain against two cue times and reads the placed segments, named event, and cut refusal.
 * @evidence contracts/development/testing.md#independent-expectations Subtracting the 1.25 s event lead from the beat gives 0.35 s and 0.75 s; the cut window ends at 0.575 s.
 */
export async function test_motions_perform_align_lead_in(): Promise<void> {
  const { state } = await standingPerformanceState();
  const performer = state.performers[0]!;
  const starts: number[] = [];
  function hold(
    context: IAutoMovieMotionHumanActionContext,
    length: number,
    event: string,
    time: number,
  ): IAutoMovieMotionHumanPrepared {
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "held", length, fixed: true, event: false }],
    });
    const base = AutoMovieMotionHumanBase.entered(context, { phases });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: { ...base, events: [{ name: event, time }] },
      parts: [],
    });
  }
  function play(beat: number): AutoMovieMotionHumanPerformance {
    const chain = AutoMovieMotionHumanChain.subject(performer.subject)
      .play({
        name: "tread",
        params: {},
        template: (context) => ({
          ...hold(context, TREAD, "raise", TREAD * RAISE),
          interrupts: {
            block: [
              { window: { start: 0, end: "raise" }, kind: "inertialize", entry: 0 },
            ],
          },
        }),
      })
      .play({
        name: "block",
        anchor: "block",
        params: {},
        template: (context) => {
          starts.push(context.offset);
          return hold(context, LEAD + 0.25, "arrive", LEAD);
        },
      })
      .sync({ of: "bell", event: "beat", align: "arrive" });
    return new AutoMovieMotionHumanPerformance({
      seed: "align-lead-in",
      performers: [performer],
      cues: { bell: [{ name: "beat", time: beat }] },
      composition: chain.node,
    });
  }

  // 1. Entered inside the window at the aligned start.
  const performance = play(1.6);
  const segments = performance.segments(performer.subject);
  const [lead, synced] = segments;
  const arrive: number = performance.time({ of: "block", event: "arrive" });
  TestValidator.predicate(
    "block starts at 0.35 s, arrives on the beat, and the tread plays until it",
    segments.length === 2 &&
      synced !== undefined &&
      lead !== undefined &&
      nclose(synced.entryTime, 0.35, HUMAN_SCHEDULE_CUT_TOLERANCE) &&
      nclose(arrive, 1.6, HUMAN_SCHEDULE_CUT_TOLERANCE) &&
      nclose(lead.end, synced.entryTime, 1e-12),
  );

  // 2. Trials start at the beat and settle at the retained placement.
  TestValidator.predicate(
    "the only preparation at the beat is the initial trial",
    starts.length >= 2 &&
      nclose(starts[0]!, 1.6, 1e-12) &&
      starts.slice(1).every((start) =>
        nclose(start, 0.35, HUMAN_SCHEDULE_CUT_TOLERANCE),
      ) &&
      nclose(synced!.context.offset, 0.35, HUMAN_SCHEDULE_CUT_TOLERANCE),
  );

  // 3. The start itself past the window.
  const refused: unknown = ((): unknown => {
    try {
      play(2);
    } catch (error) {
      return error;
    }
    return undefined;
  })();
  TestValidator.predicate(
    "a start past raise is refused at its own share",
    refused instanceof AutoMovieMotionHumanRefusal &&
      refused.kind === "cut" &&
      refused.reason.includes(
        "tread cannot be cut into block at share 0.326",
      ) &&
      refused.reason.includes("[0, raise]"),
  );
}

/** The lead-in's duration, seconds. */
const TREAD: number = 2.3;

/** The share of the lead-in at its `raise` event. */
const RAISE: number = 0.25;

/** The time from `block`'s start to its `arrive`, seconds. */
const LEAD: number = 1.25;
