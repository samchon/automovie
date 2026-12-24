import type { IAutoMovieJointTurn, IAutoMovieViolationAppendSink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { validateJointTurns } from "./validateJointTurns";

const TURN: IAutoMovieJointTurn = {
  bone: "leftLowerLeg", axis: "twist", by: "flexion", rows: [{ at: 0, turn: 0 }, { at: 90, turn: -15 }],
};

function paths(over: Partial<IAutoMovieJointTurn>): unknown[] {
  const output: unknown[] = [];
  validateJointTurns(
    {
      bones: [{ bone: "leftLowerLeg", parent: null, rest: Transform.identity(), constraint: null }],
      turns: [{ ...TURN, ...over }],
    },
    "$s",
    { push: (_: unknown, path: unknown): void => void output.push(path) } as unknown as IAutoMovieViolationAppendSink,
  );
  return output;
}

describe("validateJointTurns", (): void => {
  test("admits a joint that turns as it bends", (): void => {
    assert.deepEqual(paths({}), []);
  });

  test("reports each part that cannot be read", (): void => {
    assert.deepEqual(paths({ bone: "leftHand" }), ["$s.turns[0].bone"]);
    assert.deepEqual(paths({ by: "twist" }), ["$s.turns[0].by"]);
    assert.deepEqual(paths({ rows: [] }), ["$s.turns[0].rows"]);
    assert.deepEqual(paths({ rows: [{ at: 1, turn: 0 }, { at: 1, turn: 2 }] }), ["$s.turns[0].rows[1].at"]);
    assert.deepEqual(paths({ rows: [{ at: NaN, turn: 0 }] }), ["$s.turns[0].rows[0].at"]);
    assert.deepEqual(paths({ rows: [{ at: 0, turn: Infinity }] }), ["$s.turns[0].rows[0].turn"]);
  });
});
