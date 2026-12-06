import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanAuditSolverContact } from "./IHumanAuditSolverContact";
import { prepareSplitSolvedHumanAuditSpan } from "./prepareSplitSolvedHumanAuditSpan";

/** A plant of one foot on the ground over the whole action. */
function plant(part: "leftFoot" | "rightFoot"): IAutoMovieMotionHumanContactWindow {
  return { part, kind: "plant", start: 0, end: 1, support: { kind: "ground" } };
}

/** A 4 s stand from 0 s planting both feet. */
const STAND: IAutoMovieMotionHumanAuditMotion.ISpan = {
  name: "stand",
  offset: 0,
  entryTime: 0,
  end: 4,
  plan: { end: 4, contacts: [plant("leftFoot"), plant("rightFoot")] },
};

/** The solver touches the floor with the left foot from 2 to 5 s. */
const SOLVED: IHumanAuditSolverContact[] = [
  { part: "leftFoot", support: { kind: "ground" }, start: 2, end: 5 },
];

/** The solver owns the left leg. */
function owns(window: IAutoMovieMotionHumanContactWindow): boolean {
  return window.part === "leftFoot";
}

describe("prepareSplitSolvedHumanAuditSpan", () => {
  test("replaces owned windows with clipped solver contacts inside the owned range", () => {
    const pieces = prepareSplitSolvedHumanAuditSpan(
      { start: 1, end: 3, root: false },
      SOLVED,
      owns,
    )(STAND);
    assert.deepEqual(
      pieces.map(({ entryTime, end, physical, plan }) => [
        entryTime,
        end,
        physical,
        plan.contacts,
      ]),
      [
        [0, 1, undefined, STAND.plan.contacts],
        [
          1,
          3,
          undefined,
          [
            plant("rightFoot"),
            // 2 to 3 s of a 4 s action from 0 s.
            { part: "leftFoot", kind: "bear", start: 0.5, end: 0.75, support: { kind: "ground" } },
          ],
        ],
        [3, 4, undefined, STAND.plan.contacts],
      ],
    );
  });

  test("takes no balance judgement inside when the solver owns the root", () => {
    const pieces = prepareSplitSolvedHumanAuditSpan(
      { start: 1, end: 3, root: true },
      SOLVED,
      owns,
    )(STAND);
    assert.deepEqual(
      pieces.map(({ physical }) => physical),
      [undefined, false, undefined],
    );
  });

  test("keeps no empty piece when the owned range reaches an end of the action", () => {
    const pieces = prepareSplitSolvedHumanAuditSpan(
      { start: -1, end: 5, root: false },
      SOLVED,
      owns,
    )(STAND);
    assert.deepEqual(
      pieces.map(({ entryTime, end }) => [entryTime, end]),
      [[0, 4]],
    );
  });

  test("returns an action outside the owned range as it is", () => {
    const later: IAutoMovieMotionHumanAuditMotion.ISpan = {
      ...STAND,
      offset: 5,
      entryTime: 5,
      end: 6,
    };
    const split = prepareSplitSolvedHumanAuditSpan(
      { start: 1, end: 3, root: true },
      SOLVED,
      owns,
    );
    assert.deepEqual(split(later), [later]);
    // An action ending where the range starts does not overlap it.
    assert.deepEqual(split({ ...STAND, end: 1 }), [{ ...STAND, end: 1 }]);
  });
});
