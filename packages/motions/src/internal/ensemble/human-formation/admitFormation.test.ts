import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { admitFormation } from "./admitFormation";

test("a formation that follows an unplanned group member is refused, not read through an absent guide", (): void => {
  const formation: IAutoMovieMotionHumanFormation = {
    blocks: [],
    frame: {
      kind: "member",
      subject: "a",
      group: {
        type: "group",
        spacing: {
          type: "advancing",
          members: [{ subject: "a" }],
          exit: { x: 0, y: 0, z: 2 },
          pace: { gait: "walk", seed: "queue" },
          start: 0,
        },
      },
    },
  };
  const admitted: ReturnType<typeof admitFormation> = admitFormation(
    formation,
    (): never => assert.fail("a member frame reads no guide"),
  );
  assert.equal(admitted.success, false);
  if (admitted.success) return;
  assert.equal(admitted.value, null);
  assert.match(
    JSON.stringify(admitted.errors),
    /advancing group movement the performance planned no way for/,
  );
});
