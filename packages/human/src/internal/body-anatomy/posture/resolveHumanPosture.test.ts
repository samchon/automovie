import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_POSTURE_A } from "./HUMAN_POSTURE_A";
import { HUMAN_POSTURE_ANATOMICAL } from "./HUMAN_POSTURE_ANATOMICAL";
import type { IHumanPosture } from "./IHumanPosture";
import { resolveHumanPosture } from "./resolveHumanPosture";

test("a person without a posture is drawn in the A-pose", (): void => {
  assert.deepEqual(resolveHumanPosture(), HUMAN_POSTURE_A);
  assert.deepEqual(resolveHumanPosture({ base: "a" }), HUMAN_POSTURE_A);
});

test("a stated angle replaces only that of the base", (): void => {
  const ring = { spread: 1, flexion: 2, pip: 3, dip: 4 };
  const own: IHumanPosture = resolveHumanPosture({ base: "t", elbowFlexion: 0.5, fingers: { ring } });
  assert.deepEqual(own, {
    ...HUMAN_POSTURE_ANATOMICAL,
    shoulderAbduction: 90,
    elbowFlexion: 0.5,
    fingers: { ...HUMAN_POSTURE_ANATOMICAL.fingers, ring },
  });
});
