import type {
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateFormationSlotMotions } from "./validateFormationSlotMotions";

const STILL: IAutoMovieFormationSlotState = {
  present: true,
  offset: { x: 0, y: 0, z: 0 },
  facingOffsetDeg: 0,
};

function cue(
  id: string,
  slots: number[],
  start: number,
  end: number,
  formation: string = "f",
): IAutoMovieFormationSlotMotion {
  return { id, formation, slots, start, end, from: STILL, to: STILL, easing: "linear" };
}

const CONTRACT = {
  id: "shot",
  participants: [{ kind: "formation" as const, id: "f" }],
  durationSeconds: 10,
};

function fields(cues: IAutoMovieFormationSlotMotion[]): string[] {
  return validateFormationSlotMotions(CONTRACT, {
    formations: [{ id: "f", count: 4, heroes: [] }],
    formationSlotMotions: cues,
  }).map((d) => d.message.split(" ")[0]!);
}

describe("validateFormationSlotMotions", (): void => {
  test("disjoint cues on one slot and overlapping cues on two slots pass", (): void => {
    assert.deepEqual(fields([cue("a", [0], 0, 2), cue("b", [0], 2, 4), cue("c", [1], 1, 3)]), []);
  });

  test("an overlap on a shared slot is reported on the later cue", (): void => {
    assert.deepEqual(fields([cue("a", [0, 1], 0, 2), cue("b", [1], 1, 3)]), ["formationSlotMotion:b.start"]);
  });

  test("a repeated id, an unknown formation and a bad interval are each reported", (): void => {
    assert.deepEqual(fields([cue("a", [0], 0, 1), cue("a", [1], 0, 1)]), ["formationSlotMotion:a"]);
    assert.deepEqual(fields([cue("x", [0], 0, 1, "g")]), ["formationSlotMotion:x.formation"]);
    assert.deepEqual(fields([cue("t", [0], 5, 11)]), ["formationSlotMotion:t.time"]);
  });

  test("an empty, repeated, negative or out-of-count slot list is refused once", (): void => {
    for (const slots of [[], [1, 1], [-1], [4]])
      assert.deepEqual(fields([cue("s", slots, 0, 1)]), ["formationSlotMotion:s.slots"]);
  });

  test("a slot promoted to a named actor is refused with its actor", (): void => {
    const [diagnostic] = validateFormationSlotMotions(CONTRACT, {
      formations: [
        {
          id: "f",
          count: 4,
          heroes: [
            {
              slot: 2,
              actor: "captain",
              transform: {
                translation: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 1, y: 1, z: 1 },
              },
            },
          ],
        },
      ],
      formationSlotMotions: [cue("h", [2], 0, 1)],
    });
    assert.match(diagnostic?.message ?? "", /^formationSlotMotion:h\.slots .*2 is "captain"/);
  });

  test("offsets past 1e9 m and facings past 360000 degrees are refused", (): void => {
    assert.deepEqual(
      fields([{ ...cue("o", [0], 0, 1), to: { ...STILL, offset: { x: 1e9 + 1, y: 0, z: 0 } } }]),
      ["formationSlotMotion:o.to"],
    );
    assert.deepEqual(
      fields([{ ...cue("o", [0], 0, 1), from: { ...STILL, facingOffsetDeg: -360001 } }]),
      ["formationSlotMotion:o.from"],
    );
  });

  test("more than 1024 singled-out members is one shot-level finding", (): void => {
    const many = validateFormationSlotMotions(CONTRACT, {
      formations: [{ id: "f", count: 2000, heroes: [] }],
      formationSlotMotions: [cue("m", Array.from({ length: 1025 }, (_, i) => i), 0, 1)],
    });
    assert.deepEqual(many.map((d) => d.message.split(" ")[0]), ["formationSlotMotions"]);
  });
});
