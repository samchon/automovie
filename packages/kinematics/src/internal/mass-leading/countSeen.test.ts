import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import type { IMassGroup } from "./IMassGroup";
import { countSeen } from "./countSeen";

const [TOLERANCE, STEP, STRIDE]: readonly [number, number, number] = [1e-3, 0.4, 0.4];
const gravity: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };
const start: AutoMovieKinematicsMassMovement.IState = { centre: { x: 0, y: 0.9, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };

test("a walk sees as many of its steps as still move the mass, however many follow", (): void => {
  const until: number = 2 * STEP;
  const [short, long] = [walk(20), walk(60)];
  const seen: number = count(short, until);
  assert.ok(seen > 2 && seen < 12, `${seen} phases`);
  assert.equal(count(long, until), seen);

  const [whole, part] = [move(short), move(short.slice(0, seen))];
  for (let second: number = 0; second <= until; second += until / 16) {
    const [one, two] = [placeAt(whole, second), placeAt(part, second)];
    const missed: number = Math.max(...one.map((value, axis) => Math.abs(value - two[axis]!)));
    assert.ok(missed <= TOLERANCE, `${missed} m at ${second} s`);
  }
});

test("a place that is wanted later, a state at the end and a landing are seen", (): void => {
  const phases: readonly IPhase[] = walk(20);
  const wish: AutoMovieKinematicsMassMovement.IWish = {
    second: 15.5 * STEP, statement: 0, rank: 1000, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 3 }],
  };
  assert.equal(count(phases, STEP, null, [wish]), 16);
  assert.equal(count(phases, STEP, start), 20);
  const seen: number = count(phases, STEP);
  const flying: readonly IPhase[] = phases.map((one, index) => (index === seen - 1 ? { ...one, contacts: [] } : one));
  assert.equal(count(flying, STEP), seen + 1);
});

type IPhase = AutoMovieKinematicsMassMovement.IPhase & IMassGroup.IPhase;

function count(
  phases: readonly IPhase[],
  until: number,
  end: AutoMovieKinematicsMassMovement.IState | null = null,
  wishes: readonly AutoMovieKinematicsMassMovement.IWish[] = [],
): number {
  return countSeen({ phases, until }, start, end, wishes, gravity, TOLERANCE);
}

/** Single supports that follow each other, one stride further on each. */
function walk(steps: number): readonly IPhase[] {
  return Array.from({ length: steps }, (_, step) => ({
    phase: step, interval: { start: step * STEP, end: (step + 1) * STEP },
    mass: 70, applied: [], inner: null, bodies: [0], burdens: [],
    contacts: [{
      at: {
        relation: step, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
        corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ x: step * STRIDE + 0.12 * x!, y: 0, z: 0.05 * z! })),
      },
      moves: null,
    }],
  }));
}

function move(phases: readonly IPhase[]): AutoMovieKinematicsMassMovement.IMovement {
  const moved = AutoMovieKinematicsMassMovement.move({
    gravity, holds: [], tolerance: TOLERANCE, groups: [{ bodies: Int32Array.of(0), phases, start, end: null, wishes: [] }],
  });
  return moved.value.groups[0]!;
}

function placeAt({ masses }: AutoMovieKinematicsMassMovement.IMovement, second: number): readonly number[] {
  return evaluateStagedCurve(masses.find(({ interval }) => second <= interval.end)!.centre, second);
}
