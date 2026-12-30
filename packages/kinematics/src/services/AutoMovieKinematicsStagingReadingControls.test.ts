import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { stageSixLegged } from "../internal/test/stageSixLegged";
import { AutoMovieKinematicsStagingReading } from "./AutoMovieKinematicsStagingReading";

describe("AutoMovieKinematicsStagingReading public controls", (): void => {
  test("locate returns segments unchanged on clean stagings and maps nested omissions across edit and restore", (): void => {
    const start: IAutoMovieStagingStatement = { type: "instant", id: "start", at: { type: "second", second: 0 } };
    const clean = acceptStaged(readStaged(stageSixLegged([start])));
    const segments = ["statements", 0, "at"] as const;
    assert.equal(AutoMovieKinematicsStagingReading.locate({ staging: clean, segments }), segments);

    const bad: IAutoMovieStagingStatement = {
      type: "condition",
      id: "broken",
      when: { type: "moment", at: { type: "instant", id: "missing-moment" } },
      that: {
        type: "within",
        measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "walker", frame: "hub" } },
        within: { most: 9 },
      },
    };
    const mended = readStaged(stageSixLegged([
      start,
      bad,
      { type: "group", id: "outer", statements: [bad, start] },
    ]));
    assert.equal(mended.success, false);
    assert.ok(mended.value !== null);
    const mapped = AutoMovieKinematicsStagingReading.locate({
      staging: mended.value,
      segments: ["statements", 1, "statements", 0],
    });
    assert.deepEqual(mapped, ["statements", 2, "statements", 1]);
    // Restore to clean returns exact reference again.
    assert.equal(AutoMovieKinematicsStagingReading.locate({ staging: clean, segments }), segments);
  });

  test("defaultRank orders relation, clearance, balance, and other strictly", (): void => {
    const ranks = (["relation", "clearance", "balance", "other"] as const).map((of) =>
      AutoMovieKinematicsStagingReading.defaultRank({ of }),
    );
    assert.ok(ranks[0]! < ranks[1]! && ranks[1]! < ranks[2]! && ranks[2]! < ranks[3]!);
  });

  test("until-moment cycle expansion checks tolerances and rig materials once across passes", (): void => {
    const start: IAutoMovieStagingStatement = { type: "instant", id: "start", at: { type: "second", second: 0 } };
    const stop: IAutoMovieStagingStatement = { type: "instant", id: "stop", at: { type: "second", second: 3 } };
    const cycle: IAutoMovieStagingStatement = {
      type: "cycle",
      id: "stride",
      from: { type: "instant", id: "start" },
      until: { type: "moment", at: { type: "instant", id: "stop" }, pass: "finished" },
      period: { prefers: 1, least: 1, most: 1 },
      members: [{ phase: 0, statements: [{ type: "instant", id: "step" }] }],
    };
    const base = stageSixLegged([start, stop, cycle]);
    let toleranceReads = 0;
    const watched = {
      ...base,
      tolerance: {
        get distance() {
          ++toleranceReads;
          return base.tolerance.distance;
        },
        angle: base.tolerance.angle,
        time: base.tolerance.time,
      },
    };
    const resolved = acceptStaged(readStaged(watched));
    assert.equal(resolved.cycles.length, 1);
    assert.ok(resolved.cycles[0]!.passes >= 3);
    assert.equal(toleranceReads, 1);

    // Edit and restore parity on widened numeric/vector fields (e.g. keyed scalar and 3D vector goal).
    const startAgain: IAutoMovieStagingStatement = { type: "instant", id: "start", at: { type: "second", second: 0 } };
    const endAgain: IAutoMovieStagingStatement = { type: "instant", id: "end", at: { type: "second", second: 2 } };
    const makeGoal = (x: number): IAutoMovieStagingStatement => ({
      type: "goal",
      id: "reach",
      when: { type: "moment", at: { type: "instant", id: "end" } },
      aim: {
        type: "frame",
        frame: { type: "body", body: "walker", frame: "hub" },
        in: { type: "world" },
        hold: {
          x: { type: "held", value: x },
          y: { type: "held", value: 0.5 },
          z: { type: "held", value: 0 },
        },
      },
    });
    const baseStaged = acceptStaged(readStaged(stageSixLegged([startAgain, endAgain, makeGoal(1)])));
    const editedStaged = acceptStaged(readStaged(stageSixLegged([startAgain, endAgain, makeGoal(2)])));
    const restoredStaged = acceptStaged(readStaged(stageSixLegged([startAgain, endAgain, makeGoal(1)])));
    assert.notDeepEqual(editedStaged, baseStaged);
    assert.deepEqual(restoredStaged, baseStaged);
  });
});
