import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanParameterRig } from "./IHumanParameterRig";
import { humanParameterRig } from "./humanParameterRig";
import { placeHumanRig } from "./placeHumanRig";

type IPlaced = ReturnType<typeof placeHumanRig>;

/** Every path to a number of the measures. */
function numbers(value: unknown, path: readonly string[] = []): (readonly string[])[] {
  if (typeof value === "number") return [path];
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) => numbers(item, [...path, key]));
}

function rigOf(placed: IPlaced): IHumanParameterRig | null {
  if (!placed.success) return null;
  const rig: ReturnType<typeof humanParameterRig> = humanParameterRig(placed.value);
  return rig.success ? rig.value : null;
}

/**
 * The placement is the key of a rig. Each number of a person is changed in turn: the key
 * changes exactly when the rig does, so no old rig is handed out and none is made twice.
 */
test("the placement of a person changes with exactly those measures that change the rig", (): void => {
  const { body, head, extremities } = HUMAN_TEST_PEOPLE.averageMan.params;
  const person: placeHumanRig.IInput = { body, head, extremities };
  const placed: IPlaced = placeHumanRig(person);
  const rig: IHumanParameterRig | null = rigOf(placed);
  assert.ok(placed.success && rig !== null);
  let kept: number = 0;
  let moved: number = 0;
  for (const path of numbers(person)) {
    const changed: placeHumanRig.IInput = structuredClone(person);
    let holder: Record<string, unknown> = changed as unknown as Record<string, unknown>;
    for (const key of path.slice(0, -1)) holder = holder[key] as Record<string, unknown>;
    holder[path.at(-1)!] = (holder[path.at(-1)!] as number) * 1.001;
    const next: IPlaced = placeHumanRig(changed);
    if (!next.success) continue;
    const same: boolean = isDeepStrictEqual(next.value, placed.value);
    assert.equal(isDeepStrictEqual(rigOf(next), rig), same, path.join("."));
    if (same) ++kept;
    else ++moved;
  }
  assert.ok(kept > 0 && moved > 0);
});
