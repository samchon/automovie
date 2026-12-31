import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { reflectHumanJoints } from "../reflectHumanJoints";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import { selectHumanLimbs } from "./selectHumanLimbs";

test.each([8, 16])("an edited leg shares the foot across %d knees unless a toe reads the edited joint", (count) => {
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = { leftUpperLeg: [42, 900, 0], leftLowerLeg: [40, 500, 0], leftFoot: [46, 60, 0] };
  let visits = 0;
  for (let i = 1; i <= count; ++i) {
    const moved = i % 2 ? "leftLowerLeg" : "leftUpperLeg";
    const [x, y, z] = joints[moved]!;
    const mirror = { ...joints, [moved]: [x, y + i, z] as AutoMovieVector3Tuple };
    const forms = {
      toes: {
        middle: {
          ...HUMAN_TOE_FORMS.middletoe!,
          get joints() {
            ++visits;
            return [moved, "leftToe3Proximal"];
          },
        },
      },
    };
    const normal = selectHumanLimbs(joints, mirror, false);
    const own = selectHumanLimbs(joints, mirror, false, forms);
    assert.deepEqual(normal, { arm: false, hand: false, leg: true, foot: false });
    assert.deepEqual(own, { ...normal, foot: true });
  }
  assert.equal(visits, count);
});

test("one edited joint selects only its own limb and the end it carries", (): void => {
  const same = { arm: false, hand: false, leg: false, foot: false };
  for (const [part, change] of [
    ["Eye", same], ["Foot", { ...same, leg: true, foot: true }], ["Hand", { ...same, arm: true, hand: true }],
    ["MiddleProximal", { ...same, hand: true }], ["Toe2Proximal", { ...same, foot: true }],
  ] as const) {
    const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = {
      [`left${part}`]: [32, 10, 0], [`right${part}`]: [-32 - 1 / 0x40000, 10, 0],
    };
    const mirror = reflectHumanJoints(joints);
    assert.ok(mirror);
    assert.deepEqual(selectHumanLimbs(joints, mirror, false), change);
    assert.deepEqual(selectHumanLimbs(joints, mirror, false, { fingers: {}, toes: {} }), change);
  }
  assert.deepEqual(selectHumanLimbs({}, null, true), { ...same, hand: true });
  assert.deepEqual(selectHumanLimbs({}, null, false), same);
});
