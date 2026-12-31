import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { watchMath } from "../test/watchMath";
import { prepareSampleFormationSlotMotions } from "./prepareSampleFormationSlotMotions";

/** Rounding of a few hundred sampled steps whose values reach some tens of units. */
const EPSILON: number = 1e-11;

const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** A fall of half a radian about the world's +X. */
const FALLEN: IAutoMovieQuaternion = { x: Math.sin(0.25), y: 0, z: 0, w: Math.cos(0.25) };

function state(
  x: number,
  facingOffsetDeg: number = 0,
  present: boolean = true,
  tilt?: IAutoMovieQuaternion,
): IAutoMovieFormationSlotState {
  return { present, offset: { x, y: x / 2, z: -x }, facingOffsetDeg, ...(tilt !== undefined && { tilt }) };
}

function cue(
  id: string,
  start: number,
  end: number,
  from: IAutoMovieFormationSlotState,
  to: IAutoMovieFormationSlotState,
  easing: IAutoMovieFormationSlotMotion["easing"] = "linear",
): IAutoMovieFormationSlotMotion {
  return { id, formation: "unit", slots: [0], start, end, from, to, easing };
}

describe("the variation of a member's own motion", () => {
  const cues: IAutoMovieFormationSlotMotion[] = [
    cue("a", 1, 3, state(1), state(4, 90), "easeInOut"),
    // Touches the first, and leaves the picture when it ends at 5 s.
    cue("b", 3, 5, state(4, 90), state(6, 30, false, FALLEN), "easeOut"),
    // Begins under the second, and comes back at 6 s.
    cue("c", 4, 6, state(6, 30, false, FALLEN), state(9, 30), "easeIn"),
    // Is gone from its start at 8 s on.
    cue("d", 8, 10, state(9, 30, false), state(2, 0, false), "step"),
  ];
  const SWITCHES: readonly number[] = [5, 6, 8];
  const read = prepareSampleFormationSlotMotions(cues, "unit", [0])(0);

  test("is never less than the way that the sampled states go, and tells each switch", () => {
    const STEPS: number = 200;
    for (let i: number = 0; i < 22; ++i)
      for (const length of [0.5, 1, 2.75, 11]) {
        const [start, end]: readonly [number, number] = [i / 2, i / 2 + length];
        let [offset, turn]: readonly [number, number] = [0, 0];
        let last: IAutoMovieFormationSlotState = read(start);
        for (let k: number = 1; k <= STEPS; ++k) {
          const next: IAutoMovieFormationSlotState = read(k === STEPS ? end : start + (length * k) / STEPS);
          offset += Math.hypot(
            next.offset.x - last.offset.x, next.offset.y - last.offset.y, next.offset.z - last.offset.z);
          turn += (Math.abs(next.facingOffsetDeg - last.facingOffsetDeg) * Math.PI) / 180 +
            AutoMovieGeometryQuaternion.angle(last.tilt ?? LEVEL, next.tilt ?? LEVEL);
          last = next;
        }
        const bound = read.variation(start, end);
        assert.ok(offset <= (bound?.offset ?? 0) + EPSILON, `offset from ${start} to ${end}`);
        assert.ok(turn <= (bound?.turn ?? 0) + EPSILON, `turn from ${start} to ${end}`);
        assert.equal(
          bound?.switches ?? false,
          SWITCHES.some((second) => start < second && second <= end),
          `presence from ${start} to ${end}`,
        );
      }
  });

  test("is the share of a cue that the span covers, and nothing where one state holds", () => {
    const quarter = read.variation(3, 4)!;
    // `easeOut` has made three quarters of its way at half of its time.
    assert.ok(nclose(quarter.offset, 0.75 * Math.hypot(2, 1, 2), 1e-12));
    // The fall takes the arc of the shorter turn, and its bound allows a ten-thousandth more.
    const turn: number = 0.75 * (Math.PI / 3 + 0.5);
    assert.ok(quarter.turn >= turn && quarter.turn <= turn * 1.0001 + 1e-12);
    for (const [start, end] of [[-3, 0.5], [6, 7.5], [10, 40]] as const) {
      assert.equal(read.variation(start, end), null, `from ${start} to ${end}`);
      assert.deepEqual(read(end), read(start));
    }
    assert.equal(prepareSampleFormationSlotMotions(cues, "unit", [0])(7).variation(0, 9), null);
  });

  test("visits the cues that act and finds the first by halves", () => {
    for (const count of [16, 32]) {
      const visited: Set<number> = new Set();
      const line = Array.from({ length: count }, (_, i): IAutoMovieFormationSlotMotion => ({
        ...cue(`c${String(i).padStart(2, "0")}`, 3 * i, 3 * i + 2, state(i), state(i + 1)),
        get from(): IAutoMovieFormationSlotState {
          visited.add(i);
          return state(i);
        },
      }));
      const { variation } = prepareSampleFormationSlotMotions(line, "unit", [0])(0);
      const from: number = 3 * (count / 2) + 1;
      visited.clear();
      let offset: number = 0;
      // From the middle of one cue into the middle of the next but one.
      const midpoints: number = watchMath("floor", (): void => {
        offset = variation(from, from + 6)!.offset;
      }).length;
      assert.ok(midpoints > 0 && midpoints <= Math.log2(count) + 1, `${midpoints} midpoints`);
      assert.deepEqual([...visited], [count / 2, count / 2 + 1, count / 2 + 2]);
      assert.ok(nclose(offset, 2 * Math.hypot(1, 0.5, 1), 1e-12));
      visited.clear();
      variation(-1, 3 * count);
      assert.equal(visited.size, count);
    }
  });

  test("follows an edited cue and returns with its undo", () => {
    const vary = (motions: readonly IAutoMovieFormationSlotMotion[]) =>
      prepareSampleFormationSlotMotions(motions, "unit", [0])(0).variation(1, 4);
    assert.notDeepEqual(vary([{ ...cues[0]!, to: state(20, 90) }, ...cues.slice(1)]), vary(cues));
    assert.deepEqual(vary(cues), read.variation(1, 4));
  });
});
