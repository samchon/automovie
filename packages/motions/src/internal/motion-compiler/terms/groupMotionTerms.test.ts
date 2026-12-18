import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionHeldGroup } from "./IMotionHeldGroup";
import type { IMotionHold } from "./IMotionHold";
import { groupMotionTerms } from "./groupMotionTerms";

const moving: readonly string[] = ["ana", "ben", "cat", "dan", "cart"];

function hold(
  performer: string,
  others: readonly string[],
  start: number,
  end: number,
): IMotionHold {
  return { performer, others, start, end };
}

/* MuJoCo `engine_island_test.cc`, `DsuAssignLabelsComponentsAndCountsOnlyActiveDofs`. */
test("both ends of each hold lie in one group and a static body joins none", (): void => {
  assert.deepEqual(
    groupMotionTerms(moving, [
      hold("ana", ["floor"], 0, 4),
      hold("ben", ["floor", "cart"], 0, 4),
      hold("cat", ["cart"], 0, 4),
      hold("dan", ["floor"], 0, 4),
    ]),
    [{ members: ["ben", "cat", "cart"], start: 0, end: 4 }],
  );
});

test("a group lasts as long as the contact that formed it", (): void => {
  assert.deepEqual(
    groupMotionTerms(moving, [
      hold("ana", ["ben"], 1, 3),
      hold("cat", ["dan"], 2, 5),
      hold("ana", ["ben"], 6, 7),
    ]),
    [
      { members: ["ana", "ben"], start: 1, end: 3 },
      { members: ["cat", "dan"], start: 2, end: 5 },
      { members: ["ana", "ben"], start: 6, end: 7 },
    ],
  );
});

test("a contact holds at both its ends, so a handover passes through one shared instant", (): void => {
  assert.deepEqual(
    groupMotionTerms(moving, [
      hold("ana", ["cart"], 0, 2),
      hold("ben", ["cart"], 2, 4),
    ]),
    [
      { members: ["ana", "cart"], start: 0, end: 2 },
      { members: ["ana", "ben", "cart"], start: 2, end: 2 },
      { members: ["ben", "cart"], start: 2, end: 4 },
    ],
  );
});

test("the same members stay one group while contacts between them change", (): void => {
  assert.deepEqual(
    groupMotionTerms(moving, [
      hold("ana", ["ben"], 0, 2),
      hold("ben", ["ana"], 1, 3),
      hold("ana", ["ana"], 0, 9),
    ]),
    [{ members: ["ana", "ben"], start: 0, end: 3 }],
  );
});

test("the order of the holds has no effect", (): void => {
  const holds: readonly IMotionHold[] = [
    hold("ana", ["ben"], 0, 3),
    hold("cat", ["ben"], 1, 2),
    hold("dan", ["cart"], 1, 4),
    hold("cat", ["cart"], 2, 5),
  ];
  const groups: readonly IMotionHeldGroup[] = groupMotionTerms(moving, holds);
  for (let turn: number = 1; turn < holds.length; ++turn)
    assert.deepEqual(
      groupMotionTerms(moving, [...holds.slice(turn), ...holds.slice(0, turn)]),
      groups,
    );
  assert.deepEqual(groupMotionTerms(moving, [...holds].reverse()), groups);
});
