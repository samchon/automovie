import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanParameterRig } from "./IHumanParameterRig";
import { decodeHumanParameterRig } from "./decodeHumanParameterRig";
import { encodeHumanParameterRig } from "./encodeHumanParameterRig";
import { humanParameterRig } from "./humanParameterRig";
import { placeHumanRig } from "./placeHumanRig";

test.each([16, 32])("Validate restored Human parameter rigs before accepting matching keys for %i edits", (count): void => {
  const placed = placeHumanRig(HUMAN_TEST_PEOPLE.smallWoman.params);
  assert.ok(placed.success);
  const rig = humanParameterRig(placed.value);
  assert.ok(rig.success);
  const { skeleton, bind, observations } = rig.value;
  const valid = encodeHumanParameterRig(rig.value, "input", "sdk");
  for (let i = 0; i < count; ++i) {
    const bones = [...skeleton.bones];
    bones[i] = i % 2 ? bones[i - 1]! : { ...bones[i]!, parent: bones[i]!.bone };
    const edit = [
      { skeleton: { ...skeleton, bones } },
      { bind: bind.slice(1) },
      { observations: observations.map((o, n) => n === i ? null : o) },
      { skeleton: { ...skeleton, bones: [null] }, bind: [], observations: [] },
    ][i % 4];
    const bytes = encodeHumanParameterRig({ ...rig.value, ...edit } as IHumanParameterRig, "input", "sdk");
    assert.equal(decodeHumanParameterRig(bytes, "input", "sdk") === null, true, String(i));
    assert.deepEqual(decodeHumanParameterRig(valid, "input", "sdk"), rig.value);
  }
});

test("a stored rig returns bit for bit, and only for its own input and SDK", (): void => {
  const { body, head, extremities } = HUMAN_TEST_PEOPLE.smallWoman.params;
  const placed = placeHumanRig({ body, head, extremities });
  assert.ok(placed.success);
  const rig = humanParameterRig(placed.value);
  assert.ok(rig.success);
  const bytes: Uint8Array<ArrayBuffer> = encodeHumanParameterRig(rig.value, "input", "sdk");
  const restored = decodeHumanParameterRig(bytes, "input", "sdk");
  assert.ok(restored);
  assert.deepEqual(restored, rig.value);
  assert.deepEqual(encodeHumanParameterRig(restored, "input", "sdk"), bytes);
  assert.equal(decodeHumanParameterRig(bytes, "another", "sdk"), null);
  assert.equal(decodeHumanParameterRig(bytes, "input", "another"), null);
  assert.equal(decodeHumanParameterRig(bytes.subarray(0, bytes.length - 1), "input", "sdk"), null);
  assert.equal(decodeHumanParameterRig(new Uint8Array(0), "input", "sdk"), null);
});
