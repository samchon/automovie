import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";
import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import type { IPropSettleBaseline } from "./IPropSettleBaseline";
import { isPropStaticForSettle } from "./isPropStaticForSettle";
import { preparePropSettleBaseline } from "./preparePropSettleBaseline";
import { visitPropInteractions } from "./visitPropInteractions";

test("grip and hold shares use the action clock for placement and settlement", async () => {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const segment: IAutoMovieMotionHumanSegment = person.segments[0]!;
  for (const end of [0.5, 3]) {
    segment.motion = {
      ...segment.motion, end,
      contacts: [{
        part: "leftHand", kind: "grip", start: 0.5, end: 1,
        support: { kind: "prop", subject: "bag" },
      }],
      holds: [{ side: "right", prop: "cup", start: 0.5 }],
    };
    segment.end = segment.offset + end;
    const close: number = segment.offset + end / 2;
    for (const subject of ["bag", "cup"]) {
      const read = { subject, maxFrameTime: close, maxStateTime: -Infinity };
      for (const own of [true, false]) {
        const clear = (): boolean => visitPropInteractions(
          own ? [] : [person], [read], undefined, () => false, own ? segment : undefined,
        );
        read.maxFrameTime = close;
        assert.equal(clear(), true);
        read.maxFrameTime = close + 0.01;
        assert.equal(clear(), false);
      }
      read.maxFrameTime = -Infinity;
      read.maxStateTime = close;
      assert.equal(visitPropInteractions([person], [read], undefined, () => false), false);
    }
  }
});

test("one writer sweep distinguishes grip frames from custody at the same instant", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState(
    ["frame", "state"].map((subject: string): IAutoMovieMotionHumanProp => ({
      subject,
      frame: {
        position: { x: 1, y: 1, z: 1 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
    })),
    { sway: 0 },
  );
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const segment: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const own: IAutoMovieMotionHumanPrepared = segment.motion;
  let sweeps: number = 0;
  segment.motion = {
    ...own,
    get tracks(): IAutoMovieMotionHumanPrepared["tracks"] {
      ++sweeps;
      return own.tracks;
    },
    holds: [
      { side: "left", prop: "frame", start: 0.5 },
      { side: "right", prop: "state", start: 0.5 },
      { side: "left", prop: "state", start: 0.5 },
    ],
  };
  const t: number = segment.offset + 0.5;
  const reads: IPropRead[] = [
    { subject: "frame", maxFrameTime: t, maxStateTime: -Infinity, dynamic: false },
    { subject: "state", maxFrameTime: -Infinity, maxStateTime: t, dynamic: false },
  ];
  const baseline: IPropSettleBaseline | undefined =
    preparePropSettleBaseline(state, reads, person, t, t, own);
  assert.ok(baseline);
  assert.equal(sweeps, 1);
  assert.equal(baseline.interactors[0]!.segments.length, 0);
  assert.equal(baseline.interactors[1]!.segments.length, 1);
  assert.equal(isPropStaticForSettle(state, reads, baseline), true);
  assert.equal(sweeps, 2);
  reads[0]!.maxFrameTime = t + 0.25;
  assert.equal(isPropStaticForSettle(state, reads, baseline), false);
  reads[0]!.maxFrameTime = t;
  reads[1]!.dynamic = true;
  assert.equal(isPropStaticForSettle(state, reads, baseline), false);
  reads[1]!.dynamic = false;

  // New writers on the very same motion object invalidate the shortcut.
  segment.motion.mounts = [{ prop: "other", onto: "state", start: 0, point: "slot" }];
  assert.equal(isPropStaticForSettle(state, reads, baseline), false);
  segment.motion.mounts = [];
  segment.motion.holds = [];
  assert.equal(isPropStaticForSettle(state, reads, baseline), false);
  const reader: IAutoMovieMotionHumanPrepared = {
    ...own,
    holds: [
      { side: "left", prop: "frame", start: 0 },
      { side: "right", prop: "state", start: 0 },
    ],
  };
  assert.ok(preparePropSettleBaseline(state, reads, person, t, t, reader));
  assert.equal(preparePropSettleBaseline(state, reads, person, t, t - 0.25, reader), undefined);
  reads[0]!.dynamic = true;
  assert.equal(preparePropSettleBaseline(state, reads, person, t, t, own), undefined);
});
