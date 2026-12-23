import assert from "node:assert/strict";
import { test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { create } from "./create";
import { prepare } from "./prepare";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";

const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-12): boolean =>
  actual.every((value: number, index: number): boolean => Math.abs(value - expected[index]!) < tolerance);

void test("runs a turnless path straight from its first origin", (): void => {
  const axis: IAutoMovieViewAxis.IAxis = create([1, 0, 0], [0, 1, 0], [0, 0, 1], []);
  assert.deepEqual(axis.at(2), { origin: [1, 2, 0], u: [0, 0, 1], v: [-1, 0, 0] });
  const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet!(2);
  assert.deepEqual(jet!.first.origin, [0, 1, 0]);
  assert.deepEqual(jet!.first.u, [0, 0, 0]);
});

void test("turns the tangent onto the next segment and ends at the last centre", (): void => {
  const path: IAutoMovieResult<IAutoMovieViewJointedPath.IPath, IAutoMovieGeometryError, null> = prepare(
    [
      [0, 0, 0],
      [10, 0, 0],
      [10, 10, 0],
    ],
    [1],
  );
  assert.ok(path.success);
  const turn: IAutoMovieViewJointedPath.ITurn = path.value.turns[0]!;
  const axis: IAutoMovieViewAxis.IAxis = create([0, 0, 0], path.value.directions[0]!, [0, 0, 1], path.value.turns);
  const end: number = turn.start + 2 * turn.half + 10 - turn.setback;
  const station: number = turn.start + turn.half;
  const middle: IAutoMovieLoftSectionFrame = axis.at(station);
  const expected: number[] = [...middle.origin];
  middle.origin[0] = -99;
  assert.deepEqual(axis.at(station).origin, expected);
  axis.at(turn.start + turn.half / 2);
  assert.deepEqual(axis.at(station).origin, expected);
  const frame: IAutoMovieLoftSectionFrame = axis.at(end);
  assert.ok(near(frame.origin, [10, 10, 0], 1e-9));
  assert.ok(near(frame.u, [0, 0, 1]));
  assert.ok(near(frame.v, [-1, 0, 0]));
  assert.ok(near(axis.jet!(end)!.first.origin, [0, 1, 0]));
});

void test("rotates the chart at the turn's middle at its peak angular rate", (): void => {
  const path: IAutoMovieResult<IAutoMovieViewJointedPath.IPath, IAutoMovieGeometryError, null> = prepare(
    [
      [0, 0, 0],
      [10, 0, 0],
      [10, 10, 0],
    ],
    [1],
  );
  assert.ok(path.success);
  const turn: IAutoMovieViewJointedPath.ITurn = path.value.turns[0]!;
  const axis: IAutoMovieViewAxis.IAxis = create([0, 0, 0], [1, 0, 0], [0, 0, 1], path.value.turns);
  // Halfway through, the tangent has turned by half the angle; the quintic
  // smoothstep's rate there is 30/16 of the angle over the turn length.
  const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet!(turn.start + turn.half);
  const rate: number = (turn.angle * 30) / 16 / (2 * turn.half);
  assert.ok(near(jet!.first.origin, [Math.SQRT1_2, Math.SQRT1_2, 0]));
  assert.ok(near(jet!.second.origin, [-rate * Math.SQRT1_2, rate * Math.SQRT1_2, 0]));
});

void test("precomputes multi-turn checkpoints once in create so returned at/jet never reread turns or input vectors", (): void => {
  const path: IAutoMovieResult<
    IAutoMovieViewJointedPath.IPath,
    IAutoMovieGeometryError,
    null
  > = prepare(
    [
      [0, 0, 0],
      [10, 0, 0],
      [10, 12, 0],
      [10, 12, 14],
      [22, 12, 14],
    ],
    [1.5, 2.0, 1.25],
  );
  assert.ok(path.success);
  const rawOrigin: AutoMovieVector3Tuple = [0, 0, 0];
  const rawDirection: AutoMovieVector3Tuple = [...path.value.directions[0]!];
  const rawFirst: AutoMovieVector3Tuple = [0, 0, 1];
  const rawTurns: readonly IAutoMovieViewJointedPath.ITurn[] = path.value.turns;

  let turnReads: number = 0;
  let vectorReads: number = 0;
  const trackedTurns: readonly IAutoMovieViewJointedPath.ITurn[] = new Proxy(
    rawTurns.map(
      (turn: IAutoMovieViewJointedPath.ITurn): IAutoMovieViewJointedPath.ITurn =>
        new Proxy(turn, {
          get(
            target: IAutoMovieViewJointedPath.ITurn,
            prop: string | symbol,
          ): unknown {
            ++turnReads;
            return Reflect.get(target, prop);
          },
        }),
    ),
    {
      get(
        target: readonly IAutoMovieViewJointedPath.ITurn[],
        prop: string | symbol,
      ): unknown {
        ++turnReads;
        return Reflect.get(target, prop);
      },
    },
  );
  const trackVec = (v: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    new Proxy(v, {
      get(target: AutoMovieVector3Tuple, prop: string | symbol): unknown {
        ++vectorReads;
        return Reflect.get(target, prop);
      },
    });

  const axis: IAutoMovieViewAxis.IAxis = create(
    trackVec(rawOrigin),
    trackVec(rawDirection),
    trackVec(rawFirst),
    trackedTurns,
  );
  assert.ok(turnReads > 0);
  assert.ok(vectorReads > 0);
  const preparedTurnReads: number = turnReads;
  const preparedVectorReads: number = vectorReads;

  // Query 30 stations before, inside, between, and after all three turns.
  const lastTurn: IAutoMovieViewJointedPath.ITurn =
    rawTurns[rawTurns.length - 1]!;
  const maxStation: number = lastTurn.start + 2 * lastTurn.half + 10;
  for (let i: number = 0; i < 30; ++i) {
    const s: number = (maxStation * i) / 29;
    const frame: IAutoMovieLoftSectionFrame = axis.at(s);
    const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet!(s);
    assert.ok(jet !== null);
    assert.deepEqual(jet.value.origin, frame.origin);
    assert.deepEqual(jet.value.u, frame.u);
    assert.deepEqual(jet.value.v, frame.v);
  }
  assert.equal(turnReads, preparedTurnReads);
  assert.equal(vectorReads, preparedVectorReads);

  // Verify the final frame lands on the last waypoint along +X.
  const endStation: number =
    lastTurn.start + 2 * lastTurn.half + 12 - lastTurn.setback;
  const endFrame: IAutoMovieLoftSectionFrame = axis.at(endStation);
  assert.ok(near(endFrame.origin, [22, 12, 14], 1e-8));
  assert.ok(near(axis.jet!(endStation)!.first.origin, [1, 0, 0], 1e-12));
});
