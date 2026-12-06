import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { applauseDraw } from "./applauseDraw";

/** An ensemble whose scheduling reads only its seed and subjects. */
function ensemble(seed: string, count: number): IAutoMovieMotionHumanEnsemble.IEnsemble {
  return {
    input: {
      id: "hall",
      seed,
      count,
      get bodies(): never {
        throw new Error("an applause draw reads no body pool");
      },
    },
    members: Array.from({ length: count }, (_: unknown, index: number): IAutoMovieMotionHumanEnsemble.IMember => ({
      index,
      subject: `hall.${index}`,
      role: null,
      get body(): never {
        throw new Error("an applause draw reads no anatomy");
      },
      pool: 0,
      attributes: {},
      proficiency: { type: "level", level: "trained" },
      place: { at: { x: index, y: 0, z: 0 }, yaw: 0 },
      slot: null,
      detail: "full",
      prop: (name: string): string => `hall.${index}.${name}`,
    })),
  };
}

const draws = (random: ReturnType<typeof applauseDraw>): number[] => [0, 1, 2, 3].map((i: number) => random.float(i));

describe("applauseDraw", () => {
  test("repeats the same draws for the same seed, member and decision", () => {
    const a = ensemble("night", 2);
    const b = ensemble("night", 2);
    assert.deepEqual(draws(applauseDraw(a, a.members[1]!, "join")), draws(applauseDraw(b, b.members[1]!, "join")));
  });

  test("keeps the decisions, the members and the seeds independent of one another", () => {
    const hall = ensemble("night", 2);
    const join: number[] = draws(applauseDraw(hall, hall.members[0]!, "join"));
    assert.notDeepEqual(draws(applauseDraw(hall, hall.members[0]!, "solo")), join);
    assert.notDeepEqual(draws(applauseDraw(hall, hall.members[1]!, "join")), join);
    const other = ensemble("matinee", 2);
    assert.notDeepEqual(draws(applauseDraw(other, other.members[0]!, "join")), join);
  });

  test("draws in [0, 1)", () => {
    const hall = ensemble("night", 1);
    for (const value of draws(applauseDraw(hall, hall.members[0]!, "solo"))) assert.ok(0 <= value && value < 1, `${value}`);
  });
});
