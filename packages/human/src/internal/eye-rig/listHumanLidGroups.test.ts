import assert from "node:assert/strict";
import { test } from "vitest";

import { humanGazeJoints } from "./humanGazeJoints";
import { listHumanLidGroups } from "./listHumanLidGroups";
import { listHumanLidMotions } from "./listHumanLidMotions";
import { nameHumanLidGroup } from "./nameHumanLidGroup";

test("the motions of an eye that can act together are grouped once, smaller groups first", (): void => {
  const groups = listHumanLidGroups(listHumanLidMotions("leftEye", [
    ...humanGazeJoints(),
    ...["eyeBlinkLeft", "eyeSquintLeft"].map((channel) => ({
      channel, joint: "lid", flexion: 1, abduction: 0, twist: 0,
    })),
  ]));
  const names: string[] = groups.map(nameHumanLidGroup);
  // Of the 15 pairs two are opposite looks. A look up or down goes with one to a side.
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual([2, 3, 4, 5].map((size) => groups.filter(({ length }) => length === size).length), [13, 12, 4, 0]);
  groups.forEach(({ length }, n): void => assert.ok(n === 0 || length >= groups[n - 1]!.length));
  for (const name of ["eyeBlinkLeft_eyeSquintLeft", "eyeBlinkLeft_eyeLookOutLeft", "eyeBlinkLeft_eyeSquintLeft_eyeLookUpLeft"])
    assert.ok(names.includes(name), name);
  assert.ok(names.every((name): boolean => !(name.includes("eyeLookDown") && name.includes("eyeLookUp"))));
});

test("a channel that gives way before another one is in no group with it", (): void => {
  const names: string[] = listHumanLidGroups([
    { name: "eyeBlinkLeft", lid: "upper" },
    { name: "eyeWideLeft", lid: "upper", yields: "eyeBlinkLeft" },
    { name: "eyeSquintLeft", lid: "lower" },
    { name: "eyeLookUpLeft", axis: "flexion", angle: -25 },
  ]).map(nameHumanLidGroup);
  assert.deepEqual(names, [
    "eyeBlinkLeft_eyeSquintLeft", "eyeBlinkLeft_eyeLookUpLeft", "eyeWideLeft_eyeSquintLeft", "eyeWideLeft_eyeLookUpLeft", "eyeSquintLeft_eyeLookUpLeft",
    "eyeBlinkLeft_eyeSquintLeft_eyeLookUpLeft", "eyeWideLeft_eyeSquintLeft_eyeLookUpLeft",
  ]);
});
