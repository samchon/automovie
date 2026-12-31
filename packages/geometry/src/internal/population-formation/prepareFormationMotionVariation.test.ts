import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFormationMotion,
  IAutoMovieFormationMotionState,
  IAutoMoviePopulationLayout,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { watchMath } from "../test/watchMath";
import { prepareSampleFormationMotion } from "./prepareSampleFormationMotion";

/** Rounding of a few hundred sampled steps whose values reach some tens of units. */
const EPSILON: number = 1e-11;

const COLUMN: IAutoMoviePopulationLayout = { kind: "grid", rows: 4, columns: 1, spacing: { x: 1, z: 1 } };

function state(
  x: number,
  facingOffsetDeg: number = 0,
  lateral: number = 1,
  tilt?: IAutoMovieQuaternion,
): IAutoMovieFormationMotionState {
  return {
    translation: { x, y: x / 2, z: -x }, facingOffsetDeg,
    spacingScale: { lateral, depth: 3 - lateral }, ...(tilt !== undefined && { tilt }),
  };
}

function cue(
  id: string,
  start: number,
  end: number,
  from: IAutoMovieFormationMotionState,
  to: IAutoMovieFormationMotionState,
  easing: IAutoMovieFormationMotion["easing"] = "linear",
): IAutoMovieFormationMotion {
  return { id, formation: "unit", start, end, from, to, easing };
}

/** A turn of an angle in radians about the world's +X. */
const lean = (angle: number): IAutoMovieQuaternion =>
  ({ x: Math.sin(angle / 2), y: 0, z: 0, w: Math.cos(angle / 2) });

const distance = (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe("the variation of a unit's motion", () => {
  const cues: IAutoMovieFormationMotion[] = [
    // Starts off the state at rest, so the unit jumps there.
    cue("a", 1, 3, state(1, 10), state(9, 100, 2), "easeInOut"),
    // Overlaps the first, so it takes over in its middle.
    cue("b", 2, 5, state(9, 100, 2), state(4, 40, 1, lean(0.8)), "easeOut"),
    // Turns by less than the angle under which a blend takes the chord.
    cue("c", 6, 8, state(4, 40, 1, lean(0.8)), state(4, 40, 1, lean(0.84)), "linear"),
    cue("d", 8, 9, state(4, 40, 1, lean(0.84)), state(5, 0, 1.5), "step"),
    { ...cue("e", 11, 13, state(5, 0, 1.5), state(5, 0, 1.5), "easeIn"), layout: COLUMN },
  ];
  const motion = prepareSampleFormationMotion(cues, "unit");

  test("is never less than the way that the sampled states go", () => {
    const STEPS: number = 200;
    for (let i: number = 0; i < 28; ++i)
      for (const length of [0.25, 1, 2.75, 14]) {
        const [start, end]: readonly [number, number] = [i / 2, i / 2 + length];
        const way = { translation: 0, turn: 0, lateral: 0, depth: 0 };
        let last = motion(start);
        for (let k: number = 1; k <= STEPS; ++k) {
          const next = motion(k === STEPS ? end : start + (length * k) / STEPS);
          way.translation += distance(last.translation, next.translation);
          way.turn += (Math.abs(next.facingOffsetDeg - last.facingOffsetDeg) * Math.PI) / 180 +
            AutoMovieGeometryQuaternion.angle(
              last.tilt ?? { x: 0, y: 0, z: 0, w: 1 }, next.tilt ?? { x: 0, y: 0, z: 0, w: 1 });
          way.lateral += Math.abs(next.spacingScale.lateral - last.spacingScale.lateral);
          way.depth += Math.abs(next.spacingScale.depth - last.spacingScale.depth);
          last = next;
        }
        const bound = motion.variation(start, end);
        for (const key of ["translation", "turn", "lateral", "depth"] as const)
          assert.ok(way[key] <= (bound?.[key] ?? 0) + EPSILON, `${key} from ${start} to ${end}: ${way[key]}`);
        // The layout acts from 11 s through 13 s.
        const rearranges: boolean = end >= 11 && start < 13;
        assert.equal(bound?.rearranges ?? false, rearranges, `layout from ${start} to ${end}`);
      }
  });

  test("is the share of a cue that the span covers, and the whole of a jump into one", () => {
    const go = prepareSampleFormationMotion([cue("go", 2, 6, state(0), state(8, 90, 2))], "unit");
    const metres: number = Math.hypot(8, 4, 8);
    const half = go.variation(3, 5)!;
    assert.ok(nclose(half.translation, metres / 2, 1e-12));
    assert.ok(nclose(half.turn, Math.PI / 4, 1e-12));
    assert.ok(nclose(half.lateral, 0.5, 1e-12) && nclose(half.depth, 0.5, 1e-12));
    const jump = prepareSampleFormationMotion([cue("jump", 2, 6, state(3), state(3))], "unit").variation(1, 4)!;
    assert.ok(nclose(jump.translation, Math.hypot(3, 1.5, 3), 1e-12));
    assert.deepEqual([jump.turn, jump.rearranges], [0, false]);
  });

  test("is nothing where one state holds all the time", () => {
    for (const [start, end] of [[-2, 0.5], [5, 5.5], [9, 10.5], [13, 40]] as const) {
      assert.equal(motion.variation(start, end), null, `from ${start} to ${end}`);
      assert.deepEqual(motion(end), motion(start));
    }
    assert.equal(prepareSampleFormationMotion([], "unit").variation(0, 9), null);
  });

  test("visits the cues that act and finds the first by halves", () => {
    for (const count of [16, 32]) {
      let visits: number = 0;
      const line = Array.from({ length: count }, (_, i): IAutoMovieFormationMotion => ({
        ...cue(`c${String(i).padStart(2, "0")}`, 3 * i, 3 * i + 2, state(i), state(i + 1)),
        // The bound asks each cue that it visits for its layout.
        get layout(): undefined {
          ++visits;
          return undefined;
        },
      }));
      const { variation } = prepareSampleFormationMotion(line, "unit");
      const from: number = 3 * (count / 2) + 1;
      visits = 0;
      let translation: number = 0;
      // From the middle of one cue into the middle of the next but one.
      const midpoints: number = watchMath("floor", (): void => {
        translation = variation(from, from + 6)!.translation;
      }).length;
      assert.ok(midpoints > 0 && midpoints <= Math.log2(count) + 1, `${midpoints} midpoints`);
      assert.equal(visits, 3);
      assert.ok(nclose(translation, 2 * Math.hypot(1, 0.5, 1), 1e-12));
      visits = 0;
      variation(-1, 3 * count);
      assert.equal(visits, count);
    }
  });

  test("follows an edited cue and returns with its undo", () => {
    const edited = prepareSampleFormationMotion([{ ...cues[0]!, to: state(20, 100, 2) }, ...cues.slice(1)], "unit");
    assert.notDeepEqual(edited.variation(1, 4), motion.variation(1, 4));
    assert.deepEqual(prepareSampleFormationMotion(cues, "unit").variation(1, 4), motion.variation(1, 4));
  });
});
