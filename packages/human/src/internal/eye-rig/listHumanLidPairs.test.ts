import assert from "node:assert/strict";
import { test } from "vitest";

import { humanGazeJoints } from "./humanGazeJoints";
import { listHumanLidMotions } from "./listHumanLidMotions";
import { listHumanLidPairs } from "./listHumanLidPairs";
import { nameHumanLidPair } from "./nameHumanLidPair";

test("each two motions of an eye are paired once, except opposite looks", (): void => {
  const names: string[] = listHumanLidPairs(listHumanLidMotions("leftEye", [
    ...humanGazeJoints(),
    ...["eyeBlinkLeft", "eyeSquintLeft"].map((channel) => ({
      channel, joint: "lid", flexion: 1, abduction: 0, twist: 0,
    })),
  ])).map(nameHumanLidPair);
  // Two channels and four looks have 15 pairs, of which two are opposite looks.
  assert.equal(new Set(names).size, 13);
  for (const name of ["eyeBlinkLeft_eyeSquintLeft", "eyeBlinkLeft_eyeLookOutLeft", "eyeSquintLeft_eyeLookUpLeft"])
    assert.ok(names.includes(name), name);
  assert.ok(!names.includes("eyeLookDownLeft_eyeLookUpLeft"));
});
