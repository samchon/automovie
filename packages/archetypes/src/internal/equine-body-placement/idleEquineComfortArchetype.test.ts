import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/AutoMovieArchetypeEquineComfortCue";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_COMFORT_IDLE_GAP } from "./EQUINE_COMFORT_IDLE_GAP";
import { EQUINE_COMFORT_IDLE_SECONDS } from "./EQUINE_COMFORT_IDLE_SECONDS";
import { idleEquineComfortArchetype } from "./idleEquineComfortArchetype";

const EPSILON: number = 1e-9;

describe("idleEquineComfortArchetype", (): void => {
  test("draws the same cycle from the same seed and another from another seed", (): void => {
    assert.deepEqual(idleEquineComfortArchetype(7, 2, 120), idleEquineComfortArchetype(7, 2, 120));
    assert.notDeepEqual(idleEquineComfortArchetype(7, 2, 120), idleEquineComfortArchetype(8, 2, 120));
  });

  test("separates time-ordered acts inside the window by the authored gaps and lengths", (): void => {
    for (const seed of [1, 2, 3, 41, 977]) {
      const acts: AutoMovieArchetypeEquineComfortCue.Act[] = idleEquineComfortArchetype(seed, 10, 300);
      assert.ok(acts.length > 0, `seed ${seed} drew no act over 290 s`);
      let end: number = 10;
      for (const act of acts) {
        const gap: number = act.from - end;
        assert.ok(gap >= EQUINE_COMFORT_IDLE_GAP[0] - EPSILON && gap <= EQUINE_COMFORT_IDLE_GAP[1] + EPSILON, `gap ${gap}`);
        assert.notEqual(act.kind, "urinate");
        assert.notEqual(act.kind, "defecate");
        if (act.kind !== "urinate" && act.kind !== "defecate") {
          const bounds: readonly [number, number] = EQUINE_COMFORT_IDLE_SECONDS[act.kind];
          assert.ok(act.seconds >= bounds[0] - EPSILON && act.seconds <= bounds[1] + EPSILON, `${act.kind} ${act.seconds}`);
        }
        end = act.from + act.seconds;
        assert.ok(end <= 300);
      }
      // The next act would have ended after the window: at most one longest gap and act remain.
      assert.ok(300 - end <= EQUINE_COMFORT_IDLE_GAP[1] + 14 + EPSILON);
    }
  });

  test("alternates the resting hind and keeps paw strokes between two and four", (): void => {
    for (const seed of [5, 6, 7, 8, 9]) {
      const acts: AutoMovieArchetypeEquineComfortCue.Act[] = idleEquineComfortArchetype(seed, 0, 600);
      const rests: string[] = [];
      for (const act of acts) {
        if (act.kind === "rest") rests.push(act.side);
        if (act.kind === "paw") assert.ok(act.strokes >= 2 && act.strokes <= 4);
      }
      for (let k: number = 1; k < rests.length; k++) assert.notEqual(rests[k], rests[k - 1]);
    }
  });

  test("draws nothing when no gap fits before the end", (): void => {
    assert.deepEqual(idleEquineComfortArchetype(3, 5, 5 + EQUINE_COMFORT_IDLE_GAP[0]), []);
  });
});
