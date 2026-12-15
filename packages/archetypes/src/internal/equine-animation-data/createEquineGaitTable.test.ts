import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { prepareTimingQuadrupedGaitArchetype } from "../quadruped-gait/prepareTimingQuadrupedGaitArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { EQUINE_GAIT_REFERENCE } from "./EQUINE_GAIT_REFERENCE";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";

describe("createEquineGaitTable", (): void => {
  // Work-count guard on the prepared-data model of ozz-animation
  // `src/animation/runtime/sampling_job.cc:SamplingJob::Run`: preparation reads
  // the gait table once; repeated, reversed, shuffled and interleaved sampling
  // reads incur zero further table or row lookups.
  test("reads the prepared equine gait table once at preparation and zero times during sampling", (): void => {
    let tableReads: number = 0;
    let gaitReads: number = 0;
    const raw: AutoMovieArchetypeQuadrupedGait.ITable = EQUINE_GAIT_TABLE;
    const counted: AutoMovieArchetypeQuadrupedGait.ClockSource = {
      archetype: "horse",
      get table(): AutoMovieArchetypeQuadrupedGait.ITable {
        tableReads++;
        return {
          ...raw,
          get gaits(): AutoMovieArchetypeQuadrupedGait.ITable["gaits"] {
            gaitReads++;
            return raw.gaits;
          },
        };
      },
    };
    const walk: AutoMovieArchetypeQuadrupedGait.TimingReader = requireArchetypeFixture(
      prepareTimingQuadrupedGaitArchetype(counted, "walk", 0, EQUINE_GAIT_REFERENCE),
    );
    const trot: AutoMovieArchetypeQuadrupedGait.TimingReader = requireArchetypeFixture(
      prepareTimingQuadrupedGaitArchetype(counted, "trot", 0, EQUINE_GAIT_REFERENCE),
    );
    const afterPrepareTableReads: number = tableReads;
    const afterPrepareGaitReads: number = gaitReads;
    assert.equal(afterPrepareGaitReads, 2);

    /** The measured rows' period and fore duty at a speed, by an independent linear scan. */
    function expected(gait: "walk" | "trot", speed: number): { stride: number; duty: number } {
      const rows = raw.gaits[gait]!.rows;
      let k: number = 0;
      while (k < rows.length - 2 && rows[k + 1]!.speed <= speed) ++k;
      const low = rows[k]!;
      const high = rows[Math.min(k + 1, rows.length - 1)]!;
      const share: number = high === low ? 0 : (speed - low.speed) / (high.speed - low.speed);
      const lerp = (a: number, b: number): number => a + (b - a) * share;
      const stride: number = lerp(low.stride, high.stride);
      const stance: number = lerp(low.stances?.fore ?? low.stance, high.stances?.fore ?? high.stance);
      return { stride, duty: stance / stride };
    }
    const walkSpeeds: readonly number[] = [1.4, 1.7, 1.55, 1.7, 1.4];
    const trotSpeeds: readonly number[] = [3.0, 4.5, 3.8, 4.5, 3.0];
    for (let i: number = 0; i < walkSpeeds.length; ++i) {
      const ws: number = walkSpeeds[i]!;
      const ts: number = trotSpeeds[walkSpeeds.length - 1 - i]!;
      const w: AutoMovieArchetypeQuadrupedGait.ITiming = requireArchetypeFixture(walk(ws));
      const t: AutoMovieArchetypeQuadrupedGait.ITiming = requireArchetypeFixture(trot(ts));
      for (const [label, got, want] of [["walk", w, expected("walk", ws)], ["trot", t, expected("trot", ts)]] as const) {
        assert.ok(Math.abs(got.stride - want.stride) <= 1e-12, `${label} stride ${got.stride} ${want.stride}`);
        assert.ok(Math.abs(got.duty - want.duty) <= 1e-12, `${label} duty ${got.duty} ${want.duty}`);
      }
    }
    assert.equal(tableReads, afterPrepareTableReads);
    assert.equal(gaitReads, afterPrepareGaitReads);
  });
});
