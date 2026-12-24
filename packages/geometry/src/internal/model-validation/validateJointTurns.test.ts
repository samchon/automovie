import type { IAutoMovieJointTurn, IAutoMovieViolationAppendSink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { DEFAULT_HUMANOID_TURNS } from "../humanoid-rom/DEFAULT_HUMANOID_TURNS";
import { validateJointTurns } from "./validateJointTurns";

function paths(over: Partial<IAutoMovieJointTurn>): unknown[] {
  const output: unknown[] = [];
  validateJointTurns(
    {
      bones: [{ bone: "leftLowerLeg", parent: null, rest: Transform.identity(), constraint: null }],
      turns: [{ ...DEFAULT_HUMANOID_TURNS[0]!, ...over }],
    },
    "$s",
    { push: (_: unknown, path: unknown): void => void output.push(path) } as unknown as IAutoMovieViolationAppendSink,
  );
  return output;
}

describe("validateJointTurns", (): void => {
  test("admits the turn of a person's shin", (): void => {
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
