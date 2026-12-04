import type {
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "node:test";

test(
  "admits adjacent cut windows and reports invalid or overlapping rows",
  () => {
    const walk: IAutoMovieMotionHumanCut.IRow = {
      target: "walk",
      window: { start: 0.6, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.15,
    };
    assert.deepEqual(
      AutoMovieMotionHumanCut.row(walk),
      {
        window: { start: 0.6, end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.15,
      },
      "a row is the interrupt row without its target",
    );

    const anyRow: IAutoMovieMotionHumanCut.IRow = {
      target: "any",
      window: { start: "release", end: "end" },
      kind: "inertialize",
      entry: 0,
    };
    const early: IAutoMovieMotionHumanCut.IRow = {
      ...walk,
      window: { start: 0.2, end: 0.6 },
    };
    assert.deepEqual(
      { ...AutoMovieMotionHumanCut.table({ rows: [walk, anyRow, early] }) },
      {
        walk: [
          AutoMovieMotionHumanCut.row(walk),
          AutoMovieMotionHumanCut.row(early),
        ],
        any: [AutoMovieMotionHumanCut.row(anyRow)],
      },
      "a table groups the rows by target in order",
    );

    const refusal = (run: () => unknown): IAutoMovieMotionHumanRefusal | null => {
      try {
        run();
      } catch (error: unknown) {
        if (error instanceof AutoMovieMotionHumanRefusal) return error;
        throw error;
      }
      return null;
    };
    const overlapping = refusal(() =>
      AutoMovieMotionHumanCut.table({
        rows: [
          { ...walk, window: { start: 0.2, end: 0.7 } },
          { ...walk, window: { start: 0.6, end: 1 } },
        ],
      }),
    );
    const named = refusal(() =>
      AutoMovieMotionHumanCut.table({ rows: [anyRow, { ...anyRow, entry: 0.5 }] }),
    );
    assert.ok(
      overlapping?.kind === "cut" &&
      overlapping.axis === "rows[1]" &&
      named?.kind === "cut" &&
      named.axis === "rows[1]",
      "overlapping windows on one target are refused",
    );

    const axes: (string | undefined)[] = [
      refusal(() =>
        AutoMovieMotionHumanCut.row({ ...walk, window: { start: 0.5, end: 1.2 } }),
      )?.axis,
      refusal(() =>
        AutoMovieMotionHumanCut.row({ ...walk, window: { start: 0.8, end: 0.4 } }),
      )?.axis,
      refusal(() => AutoMovieMotionHumanCut.row({ ...walk, entry: -0.1 }))?.axis,
      refusal(() => AutoMovieMotionHumanCut.row({ ...walk, blend: -1 }))?.axis,
    ];
    assert.deepEqual(
      axes,
      ["window.end", "window.end", "entry", "blend"],
      "each row refusal on its axis",
    );

    assert.deepEqual(
      AutoMovieMotionHumanCut.row({
        target: "walk",
        window: "fromStroke",
        blend: "deliberate",
      }),
      {
        window: { start: "stroke", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanDefaults.ENTRIES["cut.deliberate"].value as number,
      },
      "a named row resolves to the plain row",
    );
    const WINDOWS: readonly IAutoMovieMotionHumanCut.Window[] = [
      "anytime",
      "fromStroke",
      "fromStrokeEnd",
      "fromRelax",
    ];
    assert.deepEqual(
      WINDOWS.map(
        (window: IAutoMovieMotionHumanCut.Window) =>
          AutoMovieMotionHumanCut.row({ target: "any", window }).window,
      ),
      [
        { start: 0, end: 1 },
        { start: "stroke", end: 1 },
        { start: "strokeEnd", end: 1 },
        { start: "relax", end: 1 },
      ],
      "each named window opens where its name says",
    );
    const BLENDS: readonly IAutoMovieMotionHumanCut.Blend[] = [
      "reflex",
      "quick",
      "smooth",
      "deliberate",
    ];
    const seconds: number[] = BLENDS.map(AutoMovieMotionHumanCut.blend);
    assert.ok(
      BLENDS.every(
        (name: IAutoMovieMotionHumanCut.Blend, i: number): boolean =>
          seconds[i] === AutoMovieMotionHumanDefaults.ENTRIES[`cut.${name}`].value,
      ) &&
      seconds.every((s: number, i: number): boolean => i === 0 || s > seconds[i - 1]!),
      "every named blend is its default's seconds, slowest last",
    );
  },
);
